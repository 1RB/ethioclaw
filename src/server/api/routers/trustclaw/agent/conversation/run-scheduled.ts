import moment from "moment";
import { continueAfterApprovals } from "../approvals/continue-after-approvals";
import { loadScheduledContext } from "../context/load-turn-context";
import { MAX_STEPS, runAgent } from "../run-agent";
import { RunRecorder } from "../run-recorder";
import { loadAgentInstance, openAppSession, setUpAgent } from "../setup";
import type { RunStatus } from "../run-status";
import { getNextCreatedAt } from "./add-message";
import { withInstanceLock } from "./with-instance-lock";

const TIME_LIMIT_SECONDS = 240;
/** Nobody is waiting, and failing means trying again only at the next due time. */
const APPS_TIMEOUT_MS = 30_000;

interface RunScheduledParams {
  instanceId: string;
  prompt: string;
}

export interface ScheduledOutcome {
  replyId: string;
  status: RunStatus;
  /** Whether the conversation has something to answer because of it. */
  isQueued: boolean;
  /** The size of the last request to the model and its answer. */
  contextTokens: number;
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
}: RunScheduledParams): Promise<ScheduledOutcome> {
  const runId = crypto.randomUUID();
  const deadline = moment().add(TIME_LIMIT_SECONDS, "seconds");
  const isLate = async () => moment().isSameOrAfter(deadline);
  const replyId = await addRows(instanceId, runId, prompt);
  const recorder = new RunRecorder({ instanceId, messageId: replyId, runId });
  recorder.begin();
  let hasTimedOut = false;
  let hasFailed = false;

  try {
    const instance = await loadAgentInstance(instanceId);
    const { model, system, tools, messages } = await setUpAgent({
      instance,
      session: await openAppSession(instanceId, APPS_TIMEOUT_MS),
      recorder,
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
      ),
      query: prompt,
      shouldPause: isLate,
    });
    await runAgent({
      model,
      system,
      messages,
      tools,
      recorder,
      replyId,
      signal: new AbortController().signal,
      shouldEnd: async () => (hasTimedOut = await isLate()),
      onChunk: () => undefined,
    });
  } catch (error) {
    hasFailed = true;
    console.error("[agent] preparing a scheduled run failed:", error);
  }

  const isDone = !hasFailed && recorder.hasFinished(MAX_STEPS);
  const status = hasTimedOut ? "stopped" : isDone ? "complete" : "failed";
  const closed = await recorder.close(status, async (tx) => {
    await tx.message.update({
      where: { id: replyId },
      data: { createdAt: await getNextCreatedAt(tx, instanceId) },
    });
    return continueAfterApprovals(tx, { instanceId, target: { replyId } });
  });
  const usage = recorder.steps.at(-1)?.usage;
  return {
    replyId,
    status,
    isQueued: closed.isOwned && closed.value.queued,
    contextTokens: (usage?.inputTokens ?? 0) + (usage?.outputTokens ?? 0),
  };
}
