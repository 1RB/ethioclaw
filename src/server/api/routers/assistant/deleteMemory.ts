import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { deleteMemoryInput } from "./deleteMemory.schema";
import { requireInstance } from "./require-instance";

export const deleteMemory = protectedProcedure
  .input(deleteMemoryInput)
  .mutation(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    await db.memory.deleteMany({ where: { id: input.id, instanceId } });
    return { id: input.id };
  });
