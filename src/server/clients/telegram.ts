import { env } from "~/env";
import { withoutRemoteMedia } from "./without-remote-media";

export function isTelegramConfigured(): boolean {
  return !!env.TELEGRAM_BOT_TOKEN && !!env.TELEGRAM_BOT_USERNAME;
}

function getTelegramApiBase(): string {
  if (!env.TELEGRAM_BOT_TOKEN) {
    throw new Error("Telegram not configured");
  }
  return `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}`;
}

const RICH_MESSAGE_MAX_LENGTH = 32768;
const LEGACY_MESSAGE_MAX_LENGTH = 4096;
/** For a preview, Telegram would fetch the first address in the text. */
const NO_PREVIEW = { is_disabled: true };

export async function sendTelegramMessage(
  chatId: string,
  markdown: string,
): Promise<void> {
  const TELEGRAM_API_BASE = getTelegramApiBase();
  const text = withoutRemoteMedia(markdown);

  // Try rich message first (Bot API 10.1+ supports tables, lists, headers, math, etc.)
  if (text.length <= RICH_MESSAGE_MAX_LENGTH) {
    const richResponse = await fetch(`${TELEGRAM_API_BASE}/sendRichMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        rich_message: { markdown: text },
      }),
    });

    if (richResponse.ok) return;

    const richBody = await richResponse.text().catch(() => "(no body)");
    console.warn(
      `[telegram] sendRichMessage failed: ${richResponse.status}, falling back to sendMessage`,
      { chatId, textLength: text.length, body: richBody },
    );
  }

  // Fallback: sendMessage with Markdown formatting
  const markdownText =
    text.length > LEGACY_MESSAGE_MAX_LENGTH
      ? text.slice(0, LEGACY_MESSAGE_MAX_LENGTH)
      : text;
  const markdownResponse = await fetch(`${TELEGRAM_API_BASE}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: markdownText,
      parse_mode: "Markdown",
      link_preview_options: NO_PREVIEW,
    }),
  });

  if (markdownResponse.ok) return;

  // Markdown parsing failed (e.g. underscores in URLs) - retry as plain text
  const plainResponse = await fetch(`${TELEGRAM_API_BASE}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: markdownText,
      link_preview_options: NO_PREVIEW,
    }),
  });

  if (!plainResponse.ok) {
    const body = await plainResponse.text().catch(() => "(no body)");
    console.error(`[telegram] sendMessage failed: ${plainResponse.status}`, {
      chatId,
      textLength: text.length,
      body,
    });
    throw new Error(
      `Telegram sendMessage failed: ${plainResponse.status} - ${body}`,
    );
  }
}

export async function sendChatAction(
  chatId: string,
  action: "typing",
): Promise<void> {
  const TELEGRAM_API_BASE = getTelegramApiBase();
  const response = await fetch(`${TELEGRAM_API_BASE}/sendChatAction`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      action,
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "(no body)");
    console.error(`[telegram] sendChatAction failed: ${response.status}`, {
      chatId,
      action,
      body,
    });
    throw new Error(
      `Telegram sendChatAction failed: ${response.status} - ${body}`,
    );
  }
}

/** Sets the bot's one reaction to a message. Null takes it back. */
export async function setTelegramReaction(
  chatId: string,
  messageId: number,
  emoji: string | null,
): Promise<void> {
  const response = await fetch(`${getTelegramApiBase()}/setMessageReaction`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      message_id: messageId,
      reaction: emoji ? [{ type: "emoji", emoji }] : [],
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "(no body)");
    throw new Error(
      `Telegram setMessageReaction failed: ${response.status} - ${body}`,
    );
  }
}
