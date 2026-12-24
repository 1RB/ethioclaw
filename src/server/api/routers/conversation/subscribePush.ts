import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { getVapidKeys } from "~/server/push/get-vapid-keys";
import { requireInstance } from "../assistant/require-instance";
import {
  subscribePushInput,
  subscribePushOutput,
} from "./subscribePush.schema";

const MAX_DEVICES = 10;

/**
 * Safe to repeat. A browser has one subscription, so if someone else signs in
 * there, its notices are theirs from then on.
 */
export const subscribePush = protectedProcedure
  .input(subscribePushInput)
  .output(subscribePushOutput)
  .mutation(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    if (!getVapidKeys()) {
      throw new TRPCError({
        code: "NOT_IMPLEMENTED",
        message: "Notifications aren't set up on this server.",
      });
    }

    const { endpoint, keys } = input;
    const row = { instanceId, ...keys, lastSeenAt: new Date() };
    await db.pushSubscription.upsert({
      where: { endpoint },
      create: { endpoint, ...row },
      update: row,
    });

    const surplus = await db.pushSubscription.findMany({
      where: { instanceId },
      orderBy: { lastSeenAt: "desc" },
      skip: MAX_DEVICES,
      select: { id: true },
    });
    if (surplus.length > 0) {
      await db.pushSubscription.deleteMany({
        where: { id: { in: surplus.map(({ id }) => id) } },
      });
    }
    return { subscribed: true };
  });
