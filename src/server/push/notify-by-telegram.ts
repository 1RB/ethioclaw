import { env } from "~/env";
import { db } from "~/server/clients/db";
import {
  isTelegramConfigured,
  sendTelegramMessage,
} from "~/server/clients/telegram";
import type { NotifyParams, NotifyReason } from "./notify-instance";

const NOTICES: Record<NotifyReason, string> = {
  approval: "Something is waiting for your approval.",
  reply_finished: "Your reply is ready.",
  action_failed: "Something you approved didn't go through.",
};

/** Returns 1 if a notice was sent. */
export async function notifyByTelegram({
  instanceId,
  reason,
  messageId,
}: NotifyParams): Promise<number> {
  if (!isTelegramConfigured()) return 0;
  const [instance, message] = await Promise.all([
    db.composioClawInstance.findUnique({
      where: { id: instanceId },
      select: { telegramChatId: true },
    }),
    messageId === null
      ? null
      : db.message.findFirst({
          where: { id: messageId, instanceId },
          select: { telegramDeliveredAt: true },
        }),
  ]);
  if (!instance?.telegramChatId) return 0;
  // They already have the reply itself there.
  if (reason === "reply_finished" && message?.telegramDeliveredAt) return 0;

  const link = new URL("/dashboard", env.NEXT_PUBLIC_APP_URL);
  if (messageId !== null) link.searchParams.set("m", messageId);
  await sendTelegramMessage(
    instance.telegramChatId,
    `${NOTICES[reason]}\n${link.href}`,
  );
  return 1;
}
