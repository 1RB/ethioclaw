import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";

export const remove = protectedProcedure.mutation(async ({ ctx }) => {
  await db.ownKey.deleteMany({ where: { userId: ctx.session.user.id } });
});
