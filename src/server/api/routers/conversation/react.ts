import { TRPCError } from "@trpc/server";
import moment from "moment";
import { protectedProcedure } from "~/server/api/trpc";
import { requireInstance } from "../assistant/require-instance";
import { touchMessages } from "../trustclaw/agent/approvals/touch-messages";
import { doesReactionStartTurn } from "../trustclaw/agent/conversation/does-reaction-start-turn";
import { REACTION_GRACE_MS } from "../trustclaw/agent/conversation/queue-due-reactions";
import { withInstanceLock } from "../trustclaw/agent/conversation/with-instance-lock";
import { ensureAnswered } from "./ensure-answered";
import { reactInput, reactOutput } from "./react.schema";

/**
 * Sets the user's reaction to one bubble of a reply. It never approves anything:
 * on a reply with an undecided request, 👍 only points at its card.
 */
export const react = protectedProcedure
  .input(reactInput)
  .output(reactOutput)
  .mutation(async ({ ctx, input: { id: messageId, bubbleKey, emoji } }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    const where = {
      messageId_bubbleKey_actor: { messageId, bubbleKey, actor: "user" as const },
    };

    const result = await withInstanceLock(instanceId, async (tx) => {
      const reply = await tx.message.findFirst({
        where: {
          id: messageId,
          instanceId,
          role: "assistant",
          messageType: "regular",
          replacedAt: null,
        },
        select: { id: true },
      });
      if (!reply) throw new TRPCError({ code: "NOT_FOUND" });

      const current = await tx.messageReaction.findUnique({ where });
      if (current && current.emoji !== emoji) {
        await tx.messageReaction.delete({ where });
      }
      if ((current?.emoji ?? null) !== emoji) {
        await touchMessages(tx, { instanceId, ids: [messageId] });
      }
      if (emoji === null) return { startsTurn: false, showCard: null };

      if (current?.emoji !== emoji) {
        await tx.messageReaction.create({
          data: {
            instanceId,
            messageId,
            bubbleKey,
            actor: "user",
            emoji,
            effectAfter: moment().add(REACTION_GRACE_MS, "ms").toDate(),
          },
        });
      }

      const card =
        emoji === "👍"
          ? await tx.approval.findFirst({
              where: {
                instanceId,
                messageId,
                status: "pending",
                expiresAt: { gt: new Date() },
              },
              orderBy: { createdAt: "desc" },
              select: { id: true },
            })
          : null;
      // Sent twice, it has had its effect or is about to.
      const isSettled = current?.emoji === emoji && current.effectAfter === null;
      return {
        startsTurn:
          !card &&
          !isSettled &&
          (await doesReactionStartTurn(tx, { instanceId, messageId, emoji })),
        showCard: card?.id ?? null,
      };
    });

    if (emoji !== null) ensureAnswered(instanceId);
    return result;
  });
