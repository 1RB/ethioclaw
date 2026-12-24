import moment from "moment";
import { db } from "~/server/clients/db";
import { notifyInstance } from "~/server/push/notify-instance";
import { loadThreadMessages } from "../../../conversation/load-thread-messages";
import type { WireEvent } from "../../../conversation/wire";
import { runPostRunTasks } from "../compaction/run-post-run-tasks";
import { openAppSession, type AppSession } from "../setup";
import { deliverMissedReplies } from "../telegram/deliver-missed-replies";
import { deliverReply } from "../telegram/deliver-reply";
import { findWaiting } from "./find-waiting";
import { hasPendingApproval } from "./has-pending-approval";
import { handOver } from "./hand-over";
import { startRunHeartbeat } from "./run-heartbeat";
import { runTurn, type TurnOutcome } from "./run-turn";
import { takeTurn, type TakenTurn } from "./take-turn";
import { waitForQuiet } from "./wait-for-quiet";
import { withInstanceLock } from "./with-instance-lock";

const MAX_TURNS = 10;
/** Leaves a minute of the hosts' `maxDuration` for calls that take long. */
const TIME_LIMIT_SECONDS = 240;
/** Someone is waiting. After this, the reply goes on without their apps. */
const APPS_TIMEOUT_MS = 6_000;

export interface RunConversationParams {
  instanceId: string;
  /** Already claimed with `claimConversation`. */
  runId: string;
  emit: (event: WireEvent) => void;
}

type NextTurn =
  | { type: "turn"; turn: TakenTurn; userId: string }
  /** Nothing waits, and the conversation is free. */
  | { type: "idle" }
  /** Something waits, but another process has to answer it. */
  | { type: "hand_over" }
  | { type: "lost" };

/** Takes the next turn or lets go of the conversation, in one step. */
function takeNext(
  { instanceId, runId }: RunConversationParams,
  canStart: boolean,
): Promise<NextTurn> {
  return withInstanceLock(instanceId, async (tx, instance) => {
    if (instance.activeRunId !== runId) return { type: "lost" };
    if (canStart) {
      const turn = await takeTurn(tx, { instanceId, runId });
      if (turn) return { type: "turn", turn, userId: instance.userId };
    }
    await tx.composioClawInstance.update({
      where: { id: instanceId },
      data: { activeRunId: null, activeRunHeartbeatAt: null },
    });
    const isWaiting =
      !canStart && (await findWaiting(tx, instanceId)).length > 0;
    return { type: isWaiting ? "hand_over" : "idle" };
  });
}

async function emitSettled(
  { instanceId, emit }: RunConversationParams,
  replyId: string,
): Promise<void> {
  const [message] = await loadThreadMessages(db, {
    instanceId,
    ids: [replyId],
  });
  if (message) emit({ type: "settled", message });
}

/**
 * Answers everything that waits, one turn after the other, until nothing does.
 * It doesn't depend on whoever started it: a closed tab changes nothing.
 */
export async function runConversation(
  params: RunConversationParams,
): Promise<void> {
  const { instanceId, runId, emit } = params;
  const deadline = moment().add(TIME_LIMIT_SECONDS, "seconds").toDate();
  const stopHeartbeat = startRunHeartbeat(instanceId, runId);
  const openSession = () => {
    const opening = openAppSession(instanceId, APPS_TIMEOUT_MS);
    opening.catch((error) =>
      console.error("[agent] opening the apps failed:", error),
    );
    return opening;
  };
  let session: Promise<AppSession> = openSession();
  const notices: Promise<unknown>[] = [];
  let areAppsMissing = false;
  let contextTokens = 0;
  let next: NextTurn = { type: "lost" };

  const finishTurn = async (turn: TakenTurn, outcome: TurnOutcome) => {
    const { replyId } = turn;
    if (outcome.status === null) {
      emit({ type: "dropped", replyId });
      return;
    }
    await emitSettled(params, replyId);
    if (turn.isFromTelegram) {
      await deliverReply({ instanceId, replyId });
      return;
    }
    const isHeld = await hasPendingApproval(instanceId, replyId);
    const isOver = outcome.status === "complete" || outcome.ending === "time";
    if (isHeld || isOver) {
      notices.push(
        notifyInstance({
          instanceId,
          reason: isHeld ? "approval" : "reply_finished",
          messageId: replyId,
        }),
      );
    }
  };

  try {
    await deliverMissedReplies(instanceId);
    for (let count = 0; ; count++) {
      const canStart = count < MAX_TURNS && moment().isBefore(deadline);
      if (canStart) {
        // More can come in while the apps are being reached.
        await session.catch(() => undefined);
        await waitForQuiet(instanceId);
      }
      next = await takeNext(params, canStart);
      if (next.type !== "turn") break;

      const { turn, userId } = next;
      if (areAppsMissing) session = openSession();
      emit({
        type: "turn",
        replyId: turn.replyId,
        answers: turn.messages
          .filter(({ messageType }) => messageType === "regular")
          .map(({ id }) => id),
        createdAt: turn.createdAt,
      });
      const outcome = await runTurn({
        instanceId,
        userId,
        runId,
        turn,
        session,
        deadline,
        emit,
      });
      areAppsMissing = await session.then(
        () => false,
        () => true,
      );
      if (outcome.contextTokens > 0) contextTokens = outcome.contextTokens;
      await finishTurn(turn, outcome);
    }
  } catch (error) {
    console.error("[agent] the conversation's run failed:", error);
    await release(instanceId, runId);
  } finally {
    stopHeartbeat();
  }

  emit({ type: "idle" });
  if (next.type === "hand_over") await handOver(instanceId);
  if (contextTokens > 0) await runPostRunTasks(instanceId, contextTokens);
  await Promise.all(notices);
}

/** After an unexpected error. Messages that wait are left to the next run. */
async function release(instanceId: string, runId: string): Promise<void> {
  try {
    await db.composioClawInstance.updateMany({
      where: { id: instanceId, activeRunId: runId },
      data: { activeRunId: null, activeRunHeartbeatAt: null },
    });
  } catch (error) {
    console.error("[agent] releasing the conversation failed:", error);
  }
}
