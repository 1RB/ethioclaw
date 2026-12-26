import moment from "moment";
import type { StepResult, ToolSet } from "ai";
import type { WireEvent } from "../../../conversation/wire";
import { isRunOver } from "~/server/worker/run-deadline";
import { AiBudget } from "../../ai-limit/ai-budget";
import { getLimitEnding, getLimitReply } from "../../ai-limit/describe-limit";
import { continueAfterApprovals } from "../approvals/continue-after-approvals";
import { touchMessages } from "../approvals/touch-messages";
import { loadTurnContext } from "../context/load-turn-context";
import { MAX_STEPS, OVERTIME_SECONDS, runAgent } from "../run-agent";
import { RunRecorder } from "../run-recorder";
import type { RunStatus } from "../run-status";
import { loadAgentInstance, setUpAgent, type AppSession } from "../setup";
import { startTelegramTurn } from "../telegram/start-telegram-turn";
import {
  getAcknowledgement,
  type Acknowledgement,
} from "./get-acknowledgement";
import { getTurnRecords } from "./get-turn-records";
import { isRepeatedNotice } from "./is-repeated-notice";
import { parseNoteReason } from "./note-reason.schema";
import { reopenTurn } from "./reopen-turn";
import type { TakenTurn } from "./take-turn";
import { TurnControl, type TurnEnding } from "./turn-control";
import { db } from "~/server/clients/db";
import type { Tx } from "./with-instance-lock";

/** After a stop, how long a change that has begun gets to report back. */
const SETTLE_LIMIT_MS = 15_000;

interface RunTurnParams {
  instanceId: string;
  /** Whose limit the turn counts against. */
  userId: string;
  runId: string;
  turn: TakenTurn;
  session: Promise<AppSession>;
  /** When it has to end, so that the host doesn't cut it off. */
  deadline: Date;
  emit: (event: WireEvent) => void;
}

export interface TurnOutcome {
  /** Null if the reply was taken out of play. */
  status: RunStatus | null;
  ending: TurnEnding | null;
  /** The size of the last request to the model and its answer. */
  contextTokens: number;
}

const STATUS: Record<TurnEnding, RunStatus> = {
  stopped: "stopped",
  time: "stopped",
  lost: "stopped",
  replaced: "stopped",
  dropped: "superseded",
  unread: "superseded",
  acknowledged: "complete",
  // It ends with a sentence that says so, and offers nothing to try again.
  limit: "complete",
};

/** Whether what was approved went through, for a turn that goes on after it. */
async function hasApprovedChange(
  instanceId: string,
  turn: TakenTurn,
): Promise<boolean> {
  const replyIds = turn.messages.flatMap(({ contextNote }) => {
    const reason = parseNoteReason(contextNote);
    return reason?.type === "approvals_decided" ? [reason.replyId] : [];
  });
  if (replyIds.length === 0) return false;
  const records = (
    await getTurnRecords(db, {
      instanceId,
      targets: replyIds.map((replyId) => ({ replyId })),
    })
  ).flatMap(({ replies }) => replies.flatMap(({ record }) => record ?? []));
  return (
    records.some(({ done }) => done.length > 0) &&
    records.every(
      ({ failed, uncertain }) => failed.length === 0 && uncertain.length === 0,
    )
  );
}

async function storeReaction(
  tx: Tx,
  instanceId: string,
  turn: TakenTurn,
  emoji: string,
): Promise<void> {
  // A turn that goes on after a card has no new message, so its last one gets it.
  const message = await tx.message.findFirst({
    where: {
      instanceId,
      role: "user",
      messageType: "regular",
      deletedAt: null,
      turnId: turn.turnId,
      createdAt: { lt: turn.createdAt },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (!message) return;
  const target = {
    messageId: message.id,
    bubbleKey: "",
    actor: "assistant",
  } as const;
  await tx.messageReaction.upsert({
    where: { messageId_bubbleKey_actor: target },
    create: { ...target, instanceId, emoji, seenAt: new Date() },
    update: { emoji, seenAt: new Date() },
  });
  await touchMessages(tx, { instanceId, ids: [message.id] });
}

/** Leaves what an ended reply hadn't finished open for the next one. */
async function reopenMessages(tx: Tx, instanceId: string, replyId: string) {
  await tx.message.updateMany({
    where: {
      instanceId,
      role: "user",
      answeredById: replyId,
      deletedAt: null,
    },
    data: { needsReply: true },
  });
}

/** Answers one turn and saves how that ended. */
export async function runTurn({
  instanceId,
  userId,
  runId,
  turn,
  session,
  deadline,
  emit,
}: RunTurnParams): Promise<TurnOutcome> {
  const { replyId, turnId, guard } = turn;
  const recorder = new RunRecorder({ instanceId, messageId: replyId, runId });
  const control = new TurnControl({
    instanceId,
    runId,
    replyId,
    lastSentAt:
      turn.messages.filter((m) => m.messageType === "regular").at(-1)
        ?.createdAt ?? new Date(0),
    cutOffAt: moment(deadline).add(OVERTIME_SECONDS, "seconds").toDate(),
    recorder,
  });
  recorder.begin();
  control.start();
  const telegram = turn.isFromTelegram
    ? await startTelegramTurn(instanceId)
    : null;

  const isLate = () => isRunOver(deadline);
  const budget = new AiBudget(userId);
  // Otherwise it goes on by itself, such as after a decided card.
  const isAsked = turn.messages.some((m) => m.messageType === "regular");
  const shouldPause = async () =>
    isLate() || budget.reached !== null || (await control.hasUnread());
  let acknowledgement: Acknowledgement | null = null;
  let isRepeated = false;
  let hasFailed = false;

  const answer = async () => {
    const [instance, limit, hasApproved] = await Promise.all([
      loadAgentInstance(instanceId),
      budget.check(),
      hasApprovedChange(instanceId, turn),
    ]);
    if (limit) {
      control.end("limit");
      isRepeated =
        !isAsked && (await isRepeatedNotice(instanceId, turn.createdAt));
      recorder.addLimitNotice(
        (isAsked ? getLimitReply : getLimitEnding)(
          limit,
          instance.user.timezone,
        ),
      );
      return;
    }
    const context = await loadTurnContext({ ...instance, instanceId }, turn);
    const { model, system, tools, messages } = await setUpAgent({
      instance,
      // Without the apps it can still talk, plan and remember.
      session: await session.catch(() => null),
      recorder,
      budget,
      context: {
        instanceId,
        replyId,
        runId,
        turnId,
        source: turn.isFromTelegram ? "telegram" : "web",
        guard,
        shouldSkip: control.shouldSkip,
        recordEffect: recorder.recordEffect,
      },
      messages: context.messages,
      query: context.query,
      shouldPause,
    });

    const shouldEnd = async ({ steps }: { steps: StepResult<ToolSet>[] }) => {
      if (control.ending) return true;
      telegram?.followStep(steps.at(-1));
      acknowledgement = getAcknowledgement(
        steps,
        recorder.getParts(),
        hasApproved,
      );
      if (acknowledgement) control.end("acknowledged");
      else if (await control.hasUnread()) control.end("unread");
      else if (budget.reached) control.end("limit");
      else if (isLate()) control.end("time");
      return control.ending !== null;
    };
    await runAgent({
      model,
      system,
      messages,
      tools,
      recorder,
      replyId,
      signal: control.signal,
      shouldEnd,
      onChunk: (chunk) => emit({ type: "chunk", replyId, chunk }),
    });
    const { reached } = budget;
    // Another run can use up the rest between two steps of this one.
    if (reached && !recorder.hasFinished(MAX_STEPS)) control.end("limit");
    if (reached && control.ending === "limit") {
      // The pause is known only once a call was refused.
      isRepeated =
        !recorder.hasStarted &&
        !isAsked &&
        (await isRepeatedNotice(instanceId, turn.createdAt));
      recorder.addLimitNotice(
        (recorder.hasStarted || !isAsked ? getLimitEnding : getLimitReply)(
          reached,
          instance.user.timezone,
        ),
      );
    }
  };

  try {
    await answer();
  } catch (error) {
    hasFailed = true;
    console.error("[agent] preparing the reply failed:", error);
  }

  control.stop();
  telegram?.stop();
  const { ending } = control;
  const status = getStatus(ending, hasFailed, recorder);
  if (recorder.isRunningChanges) {
    // Shown at once. What the call came to is part of it once that is known.
    await recorder.mark(status);
    await recorder.settleCalls(SETTLE_LIMIT_MS);
  }

  // A call that was cut off is counted beside the run.
  await budget.settle();
  const isSilent = ending === "limit" && isRepeated;
  const closed = await recorder.close(status, async (tx) => {
    if (isSilent) {
      await tx.message.update({
        where: { id: replyId },
        data: { replacedAt: new Date(), runId: null },
      });
      return;
    }
    if (ending === "dropped") {
      await reopenTurn(tx, { instanceId, replyId, as: "replaced" });
      return;
    }
    if (status === "superseded") await reopenMessages(tx, instanceId, replyId);
    if (acknowledgement?.reaction && ending === "acknowledged") {
      await storeReaction(tx, instanceId, turn, acknowledgement.reaction);
    }
    // After a stop, only another decision of theirs starts anything.
    if (ending !== "stopped") {
      await continueAfterApprovals(tx, { instanceId, target: { replyId } });
    }
  });
  const usage = recorder.steps.at(-1)?.usage;
  return {
    status: closed.isOwned && ending !== "dropped" && !isSilent ? status : null,
    ending: closed.isOwned ? ending : (ending ?? "replaced"),
    contextTokens: (usage?.inputTokens ?? 0) + (usage?.outputTokens ?? 0),
  };
}

function getStatus(
  ending: TurnEnding | null,
  hasFailed: boolean,
  recorder: RunRecorder,
): RunStatus {
  if (ending) return STATUS[ending];
  return !hasFailed && recorder.hasFinished(MAX_STEPS) ? "complete" : "failed";
}
