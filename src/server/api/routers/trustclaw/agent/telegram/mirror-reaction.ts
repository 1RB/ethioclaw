import { db } from "~/server/clients/db";
import {
  isTelegramConfigured,
  setTelegramReaction,
} from "~/server/clients/telegram";
import { toTelegramReaction } from "~/server/clients/to-telegram-reaction";

/** The id of a message from Telegram, which an edit that came late extends. */
const TELEGRAM_ID = /^tg-(-?\d+)-(\d+)(?:-edit-\d+)?$/;

/**
 * Shows the assistant's reaction on the message in Telegram too. Null if the
 * message isn't from the linked chat, false if it couldn't. Never throws.
 */
export async function mirrorReaction({
  instanceId,
  messageId,
  emoji,
}: {
  instanceId: string;
  messageId: string;
  emoji: string | null;
}): Promise<boolean | null> {
  const [, chatId, telegramId] = TELEGRAM_ID.exec(messageId) ?? [];
  if (!chatId || !telegramId || !isTelegramConfigured()) return null;
  try {
    const instance = await db.composioClawInstance.findUnique({
      where: { id: instanceId },
      select: { telegramChatId: true },
    });
    if (instance?.telegramChatId !== chatId) return null;

    const reaction = emoji && toTelegramReaction(emoji);
    // The one from before would say something else, so it goes in any case.
    await setTelegramReaction(chatId, Number(telegramId), reaction);
    return emoji === null || reaction !== null;
  } catch (error) {
    console.error("[telegram] reacting failed:", error);
    return false;
  }
}
