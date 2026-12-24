import { TRPCError } from "@trpc/server";
import { withdrawApprovals } from "../approvals/withdraw-approvals";
import type { Tx } from "./with-instance-lock";

export interface ReopenTurnParams {
  instanceId: string;
  /** The reply to put aside. */
  replyId: string;
  /** "replaced" hides the reply. "superseded" keeps what it showed. */
  as: "replaced" | "superseded";
  /** Messages that must not be answered again, such as one being unsent. */
  exceptIds?: string[];
}

export interface ReopenedTurn {
  turnId: string;
  /** The messages that wait for a reply again. */
  reopenedIds: string[];
  withdrewIds: string[];
}

/**
 * Takes a reply out of play so that its turn is answered again: withdraws its
 * undecided approvals, clears its `runId`, which stops the run from starting
 * another call, and sets `needsReply` on what it had taken. Only for a turn that
 * `didAct` says did nothing. Check that under the same lock, after the reply row
 * was locked and its approvals withdrawn.
 */
export async function reopenTurn(
  tx: Tx,
  { instanceId, replyId, as, exceptIds = [] }: ReopenTurnParams,
): Promise<ReopenedTurn> {
  const reply = await tx.message.findFirst({
    where: { id: replyId, instanceId, role: "assistant" },
    select: { turnId: true, runStatus: true },
  });
  if (!reply) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Reply not found" });
  }

  const withdrewIds = await withdrawApprovals(tx, {
    instanceId,
    as: "withdrawn",
    target: { replyIds: [replyId] },
  });

  await tx.message.update({
    where: { id: replyId },
    data: {
      runId: null,
      ...(as === "replaced"
        ? {
            replacedAt: new Date(),
            ...(reply.runStatus === "running" && { runStatus: "stopped" }),
          }
        : { runStatus: "superseded" }),
    },
  });
  // Crew members write what they do to rows of their own.
  await tx.message.updateMany({
    where: { instanceId, replyToId: replyId, messageType: "hidden" },
    data: { runId: null },
  });

  const reopened = await tx.message.updateManyAndReturn({
    where: {
      instanceId,
      role: "user",
      answeredById: replyId,
      deletedAt: null,
      id: { notIn: exceptIds },
    },
    data: { needsReply: true, runStatus: "complete" },
    select: { id: true },
  });
  return {
    turnId: reply.turnId ?? replyId,
    reopenedIds: reopened.map(({ id }) => id),
    withdrewIds,
  };
}
