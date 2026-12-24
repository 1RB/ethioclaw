import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { ensureInstance } from "./ensure-instance";
import { startAgainOutput } from "./startAgain.schema";

/** A new assistant after the last one was deleted. The saved timezone is kept. */
export const startAgain = protectedProcedure
  .output(startAgainOutput)
  .mutation(async ({ ctx }) => {
    const userId = ctx.session.user.id;
    await db.user.update({
      where: { id: userId },
      data: { assistantDeletedAt: null },
    });
    const instance = await ensureInstance(userId, null);
    if (!instance) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "Your assistant was deleted again. Try once more.",
      });
    }
    return instance;
  });
