import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "./require-instance";
import { saveCrewMemberInput } from "./saveCrewMember.schema";

const MAX_CREW = 12;

export const saveCrewMember = protectedProcedure
  .input(saveCrewMemberInput)
  .mutation(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    const { id, ...data } = input;

    const crew = await db.crewMember.findMany({
      where: { instanceId },
      select: { id: true, name: true },
    });
    const taken = crew.some(
      (m) => m.id !== id && m.name.toLowerCase() === data.name.toLowerCase(),
    );
    if (taken) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "Someone on your crew already has that name",
      });
    }

    if (id) {
      const { count } = await db.crewMember.updateMany({
        where: { id, instanceId },
        data,
      });
      if (count === 0) throw new TRPCError({ code: "NOT_FOUND" });
      return { id };
    }

    if (crew.length >= MAX_CREW) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `A crew can have up to ${MAX_CREW} members`,
      });
    }
    return db.crewMember.create({
      data: { instanceId, ...data },
      select: { id: true },
    });
  });
