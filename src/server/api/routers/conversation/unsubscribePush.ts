import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "../assistant/require-instance";
import { unsubscribePushInput, unsubscribePushOutput } from "./unsubscribePush.schema";

export const unsubscribePush = protectedProcedure
  .input(unsubscribePushInput)
  .output(unsubscribePushOutput)
  .mutation(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    await db.pushSubscription.deleteMany({
      where: { instanceId, endpoint: input.endpoint },
    });
    return { subscribed: false };
  });
