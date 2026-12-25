import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "../assistant/require-instance";
import { pushTargetOutput } from "./pushTarget.schema";

/**
 * What a push is about, since pushes carry nothing. The service worker asks when
 * one arrives and keeps the answer with that notification. It must not touch
 * `lastPolledAt`: an app that isn't open would then count as open.
 */
export const pushTarget = protectedProcedure
  .output(pushTargetOutput)
  .query(async ({ ctx }) => {
    const { id } = await requireInstance(ctx.session.user.id);
    const { lastNotifiedMessageId } =
      await db.composioClawInstance.findUniqueOrThrow({
        where: { id },
        select: { lastNotifiedMessageId: true },
      });
    return { messageId: lastNotifiedMessageId };
  });
