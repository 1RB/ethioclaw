import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { requireInstance } from "../assistant/require-instance";
import { withdrawApprovals } from "../trustclaw/agent/approvals/withdraw-approvals";
import { queueNote } from "../trustclaw/agent/conversation/queue-note";
import {
  withInstanceLock,
  type Tx,
} from "../trustclaw/agent/conversation/with-instance-lock";
import { ensureAnswered } from "./ensure-answered";
import { findOwnMessage } from "./find-own-message";
import { getAlreadyDone } from "./get-already-done";
import { loadTurn } from "./load-turn";
import { replaceReplies } from "./replace-replies";
import { requestStop } from "./request-stop";
import { touchQuotes } from "./touch-quotes";
import { unsendInput, unsendOutput } from "./unsend.schema";

/** Stops what the newest turn does because of the message. Returns the number withdrawn. */
async function stopBecauseOf(
  tx: Tx,
  { instanceId, id, turnId }: { instanceId: string; id: string; turnId: string },
): Promise<{ withdrew: number; isWaiting: boolean }> {
  const turn = await loadTurn(tx, { instanceId, turnId });
  if (!turn.record.isLatest) return { withdrew: 0, isWaiting: false };

  const withdrewIds = await withdrawApprovals(tx, {
    instanceId,
    as: "withdrawn",
    target: { replyIds: turn.replyIds },
  });
  const isRunning = turn.runningReplyId !== null;
  // A finished reply without a request stays, like any answer already given.
  if (!isRunning && withdrewIds.length === 0) {
    return { withdrew: 0, isWaiting: false };
  }

  if (!turn.record.didAct) {
    const others = await tx.message.count({
      where: {
        instanceId,
        turnId,
        role: "user",
        deletedAt: null,
        id: { not: id },
      },
    });
    if (!isRunning && others === 0) {
      return { withdrew: withdrewIds.length, isWaiting: false };
    }
    const { reopenedIds } = await replaceReplies(tx, {
      instanceId,
      turn,
      exceptIds: [id],
    });
    // Tells `restore` that its reply is gone.
    await tx.message.update({ where: { id }, data: { runStatus: "stopped" } });
    return { withdrew: withdrewIds.length, isWaiting: reopenedIds.length > 0 };
  }

  if (turn.runningReplyId) {
    // It would go on doing what the message asked for. The note takes over.
    await requestStop(tx, { instanceId, replyId: turn.runningReplyId });
    await queueNote(tx, {
      instanceId,
      turnId,
      reason: { type: "unsent", messageId: id },
      guard: "ask",
    });
  }
  return { withdrew: withdrewIds.length, isWaiting: isRunning };
}

export const unsend = protectedProcedure
  .input(unsendInput)
  .output(unsendOutput)
  .mutation(async ({ ctx, input: { id } }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);

    const { isWaiting, ...result } = await withInstanceLock(
      instanceId,
      async (tx, { lastCompactionAt }) => {
        const row = await findOwnMessage(tx, { instanceId, id });
        if (!row) throw new TRPCError({ code: "NOT_FOUND" });

        if (!row.deletedAt) {
          // Going on after connecting an app was only for this message.
          await tx.message.updateMany({
            where: {
              instanceId,
              messageType: "note",
              deletedAt: null,
              id: { startsWith: `conn-connect-${id}-` },
            },
            data: { deletedAt: new Date(), needsReply: false },
          });
        }
        const isTaken = row.answeredById !== null;
        const stopped =
          isTaken && row.turnId && !row.deletedAt
            ? await stopBecauseOf(tx, { instanceId, id, turnId: row.turnId })
            : { withdrew: 0, isWaiting: false };

        if (!row.deletedAt) {
          await tx.message.update({
            where: { id },
            data: { deletedAt: new Date(), needsReply: false },
          });
          // Corrections that wait repeat the text and ask about it.
          await tx.message.updateMany({
            where: {
              instanceId,
              messageType: "note",
              needsReply: true,
              id: { startsWith: `edit-${id}-` },
            },
            data: { needsReply: false },
          });
          await touchQuotes(tx, { instanceId, id });
        }

        const record =
          isTaken && row.turnId
            ? (await loadTurn(tx, { instanceId, turnId: row.turnId })).record
            : null;
        return {
          ...stopped,
          alreadyDone: record ? getAlreadyDone(record) : [],
          savedMemory: record?.savedMemory ?? false,
          inSummary:
            lastCompactionAt !== null && row.createdAt < lastCompactionAt,
        };
      },
    );

    if (isWaiting) ensureAnswered(instanceId);
    return result;
  });
