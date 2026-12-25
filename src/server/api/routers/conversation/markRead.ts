import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "../assistant/require-instance";
import { markReadInput, markReadOutput } from "./markRead.schema";

export const markRead = protectedProcedure
  .input(markReadInput)
  .output(markReadOutput)
  .mutation(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    const message = await db.message.findFirst({
      where: { id: input.messageId, instanceId },
      select: { createdAt: true },
    });
    if (!message) throw new TRPCError({ code: "NOT_FOUND" });

    // Only ever forward, whichever of two tabs asks last.
    await db.composioClawInstance.updateMany({
      where: {
        id: instanceId,
        OR: [{ lastReadAt: null }, { lastReadAt: { lt: message.createdAt } }],
      },
      data: { lastReadAt: message.createdAt },
    });
    const { lastReadAt } = await db.composioClawInstance.findUniqueOrThrow({
      where: { id: instanceId },
      select: { lastReadAt: true },
    });
    return { lastReadAt: lastReadAt ?? message.createdAt };
  });
