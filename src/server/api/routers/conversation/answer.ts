import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { requireInstance } from "../assistant/require-instance";
import { withInstanceLock } from "../trustclaw/agent/conversation/with-instance-lock";
import { answerInput, answerOutput } from "./answer.schema";
import { ensureAnswered } from "./ensure-answered";
import { findOwnMessage } from "./find-own-message";
import { isUnanswered } from "./get-message-options";
import { loadOneMessage } from "./load-one-message";

/** Puts a message that was stopped or restored back in the queue. */
export const answer = protectedProcedure
  .input(answerInput)
  .output(answerOutput)
  .mutation(async ({ ctx, input: { id } }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);

    await withInstanceLock(instanceId, async (tx) => {
      const row = await findOwnMessage(tx, { instanceId, id });
      if (!row || row.deletedAt) throw new TRPCError({ code: "NOT_FOUND" });
      if (row.needsReply) return;
      if (!isUnanswered(row)) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "This was already answered",
        });
      }
      await tx.message.update({
        where: { id },
        data: { needsReply: true, runStatus: "complete" },
      });
    });

    ensureAnswered(instanceId);
    return { message: await loadOneMessage(instanceId, id) };
  });
