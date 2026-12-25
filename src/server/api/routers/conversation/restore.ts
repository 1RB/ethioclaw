import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { requireInstance } from "../assistant/require-instance";
import { withInstanceLock } from "../trustclaw/agent/conversation/with-instance-lock";
import { storedContent } from "../trustclaw/agent/stored-content.schema";
import { ensureAnswered } from "./ensure-answered";
import { findOwnMessage } from "./find-own-message";
import { loadOneMessage } from "./load-one-message";
import { restoreInput, restoreOutput } from "./restore.schema";
import { touchQuotes } from "./touch-quotes";

/** Undoes `unsend`, but not what that stopped or withdrew. */
export const restore = protectedProcedure
  .input(restoreInput)
  .output(restoreOutput)
  .mutation(async ({ ctx, input: { id } }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);

    const state = await withInstanceLock(instanceId, async (tx) => {
      const row = await findOwnMessage(tx, { instanceId, id });
      if (!row) throw new TRPCError({ code: "NOT_FOUND" });
      if (!row.deletedAt) return "unchanged";
      if (storedContent.parse(row.content).length === 0) return "gone";

      // Stopped, by unsending it or before that: it shows as unanswered. Not
      // taken by a reply that is still there: it waits again.
      const reply = row.answeredById
        ? await tx.message.findFirst({
            where: { id: row.answeredById, instanceId, replacedAt: null },
            select: { id: true },
          })
        : null;
      const isWaiting = row.runStatus !== "stopped" && reply === null;
      await tx.message.update({
        where: { id },
        data: { deletedAt: null, needsReply: isWaiting },
      });
      await tx.message.updateMany({
        where: { instanceId, id: `unsent-${id}`, needsReply: true },
        data: { needsReply: false },
      });
      await touchQuotes(tx, { instanceId, id });
      return isWaiting ? "waiting" : "restored";
    });

    if (state === "gone") return { message: null };
    if (state === "waiting") ensureAnswered(instanceId);
    return { message: await loadOneMessage(instanceId, id) };
  });
