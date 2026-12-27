import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "./require-instance";

/** Without the passwords. Only one that was made up can be had, by its own call. */
export const listSavedLogins = protectedProcedure.query(async ({ ctx }) => {
  const { id: instanceId } = await requireInstance(ctx.session.user.id);
  const logins = await db.savedLogin.findMany({
    where: { instanceId },
    orderBy: { origin: "asc" },
    select: {
      id: true,
      origin: true,
      username: true,
      isRejected: true,
      madeAt: true,
    },
  });
  return logins.map(({ madeAt, ...login }) => ({
    ...login,
    isMade: madeAt !== null,
  }));
});
