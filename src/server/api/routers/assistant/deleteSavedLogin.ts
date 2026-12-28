import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { deleteSavedLoginInput } from "./deleteSavedLogin.schema";
import { requireInstance } from "./require-instance";

export const deleteSavedLogin = protectedProcedure
  .input(deleteSavedLoginInput)
  .mutation(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    await db.savedLogin.deleteMany({ where: { id: input.id, instanceId } });
    return { id: input.id };
  });
