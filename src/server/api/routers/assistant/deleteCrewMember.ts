import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { deleteCrewMemberInput } from "./deleteCrewMember.schema";
import { requireInstance } from "./require-instance";

export const deleteCrewMember = protectedProcedure
  .input(deleteCrewMemberInput)
  .mutation(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    await db.crewMember.deleteMany({ where: { id: input.id, instanceId } });
    return { id: input.id };
  });
