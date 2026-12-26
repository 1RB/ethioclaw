import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "./require-instance";

/** Without the passwords, which nothing sends out again. */
export const listSavedLogins = protectedProcedure.query(async ({ ctx }) => {
  const { id: instanceId } = await requireInstance(ctx.session.user.id);
  return db.savedLogin.findMany({
    where: { instanceId },
    orderBy: { origin: "asc" },
    select: { id: true, origin: true, username: true, isRejected: true },
  });
});
