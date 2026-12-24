import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requestStop } from "~/server/clients/redis";
import { stopRunInput } from "./stopRun.schema";

/**
 * Stops a reply from any tab or visit. Without Redis there is nothing to ask,
 * and only the request that started the reply can stop it, by disconnecting.
 */
export const stopRun = protectedProcedure
  .input(stopRunInput)
  .mutation(async ({ ctx, input }) => {
    const run = await db.message.findFirst({
      where: {
        runId: input.streamId,
        runStatus: "running",
        instance: { userId: ctx.session.user.id },
      },
      select: { id: true },
    });
    return { requested: run !== null && (await requestStop(input.streamId)) };
  });
