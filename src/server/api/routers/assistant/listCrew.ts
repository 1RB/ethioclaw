import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "./require-instance";

export const listCrew = protectedProcedure.query(async ({ ctx }) => {
  const { id: instanceId } = await requireInstance(ctx.session.user.id);
  return db.crewMember.findMany({
    where: { instanceId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      emoji: true,
      role: true,
      instructions: true,
    },
  });
});
