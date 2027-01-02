import moment from "moment";
import { env } from "~/env";
import { isRunOver, startDeadline } from "~/server/worker/run-deadline";
import { AiBudget } from "../../ai-limit/ai-budget";
import { getLimitEnding } from "../../ai-limit/describe-limit";
import { continueAfterApprovals } from "../approvals/continue-after-approvals";
import { loadScheduledContext } from "../context/load-turn-context";
import { MAX_STEPS, OVERTIME_SECONDS, runAgent } from "../run-agent";
import { RunRecorder } from "../run-recorder";
import { loadAgentInstance, openAppSession, setUpAgent } from "../setup";
import type { RunStatus } from "../run-status";
import { getNextCreatedAt } from "./add-message";
import { storeSkippedNote } from "./store-skipped-note";
import { withInstanceLock } from "./with-instance-lock";

/** Nobody is waiting, and failing means trying again only at the next due time. */
const APPS_TIMEOUT_MS = 30_000;
/** After it was cut off, how long a change that has begun gets to report back. */
const SETTLE_LIMIT_MS = 15_000;

interface RunScheduledParams {
  instanceId: string;
  prompt: string;
}

export interface ScheduledOutcome {
  type: "ran";
  replyId: string;
  status: RunStatus;
  /** Whether the conversation has something to answer because of it. */
  isQueued: boolean;
  /** The size of the last request to the model and its answer. */
  contextTokens: number;
}

/** The day's limit is reached, so nothing ran. */
export interface SkippedOutcome {
  type: "skipped";
  /** The note that says so. Null if today already had one. */
  noteId: string | null;
}

function addRows(instanceId: string, runId: string, prompt: string) {
  return withInstanceLock(instanceId, async (tx) => {
    const createdAt = await getNextCreatedAt(tx, instanceId);
    const { id: replyToId } = await tx.message.create({
      data: {
        instanceId,
        role: "user",
        messageType: "hidden",
        source: "cron",
        content: [{ type: "text", text: prompt }],
        createdAt,
      },
      select: { id: true },
    });
    const { id } = await tx.message.create({
      data: {
        instanceId,
        role: "assistant",
        source: "cron",
        content: [],
        runStatus: "running",
        runId,
        heartbeatAt: new Date(),
        replyToId,
        createdAt: moment(createdAt).add(1, "ms").toDate(),
      },
      select: { id: true },
    });
    return id;
  });
}

/**
 * Runs scheduled tasks beside the conversation: it doesn't claim it, wait for it
 * or end for a new message. Its reply belongs to no turn and joins the thread at
 * the end once it is finished. What follows from it is left to the caller, who
 * has to release the jobs first.
 */
export async function runScheduled({
  instanceId,
  prompt,
}: RunScheduledParams): Promise<ScheduledOutcome | SkippedOutcome> {
  const instance = await loadAgentInstance(instanceId);
  const { timezone } = instance.user;
  const budget = new AiBudget(instance.userId);
  const limit = await budget.check();
  if (limit) {
    const noteId = await storeSkippedNote({
      instanceId,
      limit,
      timezone,
      ownKey: budget.ownKey,
    });
    return { type: "skipped", noteId };
  }

  const runId = crypto.randomUUID();
  const deadline = startDeadline();
  const cutOff = AbortSignal.timeout(
    (env.RUN_TIME_LIMIT_SECONDS + OVERTIME_SECONDS) * 1_000,
  );
  const isLate = async () => isRunOver(deadline);
  const shouldPause = async () => budget.reached !== null || (await isLate());
  const replyId = await addRows(instanceId, runId, prompt);
  const recorder = new RunRecorder({ instanceId, messageId: replyId, runId });
  recorder.begin();
  let hasTimedOut = false;
  let hasFailed = false;

  try {
    const { model, system, tools, messages } = await setUpAgent({
      instance,
      session: await openAppSession(instanceId, APPS_TIMEOUT_MS),
      recorder,
      budget,
      context: {
        instanceId,
        replyId,
        runId,
        turnId: null,
        source: "cron",
        guard: "none",
        shouldSkip: async () => false,
        recordEffect: recorder.recordEffect,
      },
      messages: await loadScheduledContext(
        { ...instance, instanceId },
        { replyId, prompt },
        budget,
      ),
      query: prompt,
      shouldPause,
    });
    await runAgent({
      model,
      system,
      messages,
      tools,
      recorder,
      replyId,
      signal: cutOff,
      shouldEnd: async () => {
        // What it did is finished, and the sentence below says that more is not.
        if (budget.reached) return true;
        return (hasTimedOut = await isLate());
      },
      onChunk: () => undefined,
    });
  } catch (error) {
    hasFailed = true;
    console.error("[agent] preparing a scheduled run failed:", error);
  }

  if (cutOff.aborted) {
    hasTimedOut = true;
    recorder.end();
    await recorder.settleCalls(SETTLE_LIMIT_MS);
    await budget.settle();
  }
  const hasFinished = recorder.hasFinished(MAX_STEPS);
  const { reached } = budget;
  // Before the first word, which is when a key turned out to be refused.
  const isSkipped = reached !== null && !recorder.hasStarted;
  const isLimited = reached !== null && !hasFailed && !hasFinished;
  if (isLimited) {
    recorder.addLimitNotice(getLimitEnding(reached, timezone, budget.ownKey));
  }
  const isDone = isLimited || (!hasFailed && hasFinished);
  const status = hasTimedOut ? "stopped" : isDone ? "complete" : "failed";
  const closed = await recorder.close(status, async (tx) => {
    if (isSkipped) {
      await tx.message.update({
        where: { id: replyId },
        data: { replacedAt: new Date(), runId: null },
      });
      return { queued: false };
    }
    await tx.message.update({
      where: { id: replyId },
      data: { createdAt: await getNextCreatedAt(tx, instanceId) },
    });
    return continueAfterApprovals(tx, { instanceId, target: { replyId } });
  });
  if (isSkipped) {
    const noteId = await storeSkippedNote({
      instanceId,
      limit: reached,
      timezone,
      ownKey: budget.ownKey,
    });
    return { type: "skipped", noteId };
  }
  const usage = recorder.steps.at(-1)?.usage;
  return {
    type: "ran",
    replyId,
    status,
    isQueued: closed.isOwned && closed.value.queued,
    contextTokens: (usage?.inputTokens ?? 0) + (usage?.outputTokens ?? 0),
  };
}
