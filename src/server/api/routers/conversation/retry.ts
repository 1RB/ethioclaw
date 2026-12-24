import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { requireInstance } from "../assistant/require-instance";
import { queueNote } from "../trustclaw/agent/conversation/queue-note";
import { withInstanceLock } from "../trustclaw/agent/conversation/with-instance-lock";
import { ensureAnswered } from "./ensure-answered";
import { loadThreadMessages } from "./load-thread-messages";
import { replaceReplies } from "./replace-replies";
import { retryInput, retryOutput } from "./retry.schema";

/**
 * Answers the newest turn again if its reply did nothing, and otherwise goes on
 * from what was done. An older reply is refused: what came after it may have done
 * the same thing already.
 */
export const retry = protectedProcedure
  .input(retryInput)
  .output(retryOutput)
  .mutation(async ({ ctx, input: { replyId } }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);

    const outcome = await withInstanceLock(instanceId, async (tx) => {
      const own = await tx.message.findFirst({
        where: { id: replyId, instanceId, role: "assistant" },
        select: { id: true },
      });
      if (!own) throw new TRPCError({ code: "NOT_FOUND" });

      const [reply] = await loadThreadMessages(tx, { instanceId, ids: [replyId] });
      const waiting = await tx.message.findFirst({
        where: { instanceId, needsReply: true, id: { not: `keep-${replyId}` } },
        select: { id: true },
      });
      if (!reply?.retry || waiting) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Something newer came after this. Send a message instead.",
        });
      }

      if (reply.retry === "rerun" && reply.turnId) {
        // Only this one. An earlier reply of the turn may be a good answer.
        const { reopenedIds } = await replaceReplies(tx, {
          instanceId,
          turn: { turnId: reply.turnId, replyIds: [replyId] },
        });
        if (reopenedIds.length === 0) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "The message this answered is gone",
          });
        }
        return "rerun";
      }
      await queueNote(tx, {
        instanceId,
        turnId: reply.turnId,
        reason: { type: "keep_going", replyId },
        guard: "none",
      });
      return "continue";
    });

    ensureAnswered(instanceId);
    return { outcome };
  });
