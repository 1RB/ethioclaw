import { env } from "~/env";
import { telegramFileAnswer } from "./telegram-files.schema";

const FETCH_LIMIT_MS = 60_000;

function getAddress(path: string): string {
  if (!env.TELEGRAM_BOT_TOKEN) throw new Error("Telegram not configured");
  return `https://api.telegram.org/${path.replace("<token>", env.TELEGRAM_BOT_TOKEN)}`;
}

/** The bytes of a file that was sent to the bot. Null if it is over 20 MB. */
export async function getTelegramFile(fileId: string): Promise<Buffer | null> {
  const response = await fetch(getAddress("bot<token>/getFile"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ file_id: fileId }),
    signal: AbortSignal.timeout(FETCH_LIMIT_MS),
  });
  const answer = telegramFileAnswer.parse(await response.json());
  if (!answer.ok) {
    if (/too big/i.test(answer.description)) return null;
    throw new Error(`Telegram getFile failed: ${answer.description}`);
  }
  const file = await fetch(
    getAddress(`file/bot<token>/${answer.result.file_path}`),
    { signal: AbortSignal.timeout(FETCH_LIMIT_MS) },
  );
  if (!file.ok) throw new Error(`Telegram file failed: ${file.status}`);
  return Buffer.from(await file.arrayBuffer());
}

export interface TelegramUpload {
  /** A photo is shown but made smaller, a document arrives as it is. */
  as: "photo" | "animation" | "document";
  name: string;
  mediaType: string;
  bytes: Uint8Array;
}

const METHODS = {
  photo: "sendPhoto",
  animation: "sendAnimation",
  document: "sendDocument",
};

export async function sendTelegramFile(
  chatId: string,
  { as, name, mediaType, bytes }: TelegramUpload,
): Promise<void> {
  const form = new FormData();
  form.set("chat_id", chatId);
  form.set(as, new Blob([new Uint8Array(bytes)], { type: mediaType }), name);
  const response = await fetch(getAddress(`bot<token>/${METHODS[as]}`), {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(FETCH_LIMIT_MS),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "(no body)");
    throw new Error(
      `Telegram ${METHODS[as]} failed: ${response.status} - ${body}`,
    );
  }
}
