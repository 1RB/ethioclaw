import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { isTelegramConfigured } from "~/server/clients/telegram";
import { getVapidKeys } from "~/server/push/get-vapid-keys";
import { requireInstance } from "../assistant/require-instance";
import { pushStatusOutput } from "./pushStatus.schema";

export const pushStatus = protectedProcedure
  .output(pushStatusOutput)
  .query(async ({ ctx }) => {
    const { id } = await requireInstance(ctx.session.user.id);
    const { telegramChatId } = await db.composioClawInstance.findUniqueOrThrow({
      where: { id },
      select: { telegramChatId: true },
    });
    return {
      publicKey: getVapidKeys()?.publicKey ?? null,
      hasTelegram: telegramChatId !== null && isTelegramConfigured(),
    };
  });
