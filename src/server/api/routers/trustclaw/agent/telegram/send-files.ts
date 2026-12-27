import { env } from "~/env";
import { sendTelegramMessage } from "~/server/clients/telegram";
import {
  sendTelegramFile,
  type TelegramUpload,
} from "~/server/clients/telegram-files";
import { readFile, type ReadFile } from "~/server/files/read-file";
import type { SentFileRef } from "./get-sent-files";

/** What Telegram takes as a photo. Anything else goes as a file. */
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const MAX_SIDES = 10_000;
const MAX_RATIO = 20;

function getForm({
  mediaType,
  size,
  width = 0,
  height = 0,
}: ReadFile): TelegramUpload["as"] {
  if (mediaType === "image/gif") return "animation";
  const isPhoto =
    /^image\/(png|jpeg|webp)$/.test(mediaType) &&
    size <= MAX_PHOTO_BYTES &&
    width > 0 &&
    height > 0 &&
    width + height <= MAX_SIDES &&
    Math.max(width / height, height / width) <= MAX_RATIO;
  return isPhoto ? "photo" : "document";
}

async function send(chatId: string, file: ReadFile): Promise<void> {
  const as = getForm(file);
  try {
    await sendTelegramFile(chatId, { ...file, as });
  } catch (error) {
    if (as === "document") throw error;
    await sendTelegramFile(chatId, { ...file, as: "document" });
  }
}

/** Never throws: each is in the app too, and the user is told where. */
export async function sendFiles(
  chatId: string,
  instanceId: string,
  files: SentFileRef[],
): Promise<void> {
  for (const { fileId, name } of files) {
    try {
      await send(chatId, await readFile(instanceId, fileId));
    } catch (error) {
      console.error("[telegram] sending a file failed:", error);
      await sendTelegramMessage(
        chatId,
        `I couldn't send "${name}" here. It is in the app: ${env.NEXT_PUBLIC_APP_URL}/dashboard`,
      ).catch((reason) =>
        console.error("[telegram] saying so failed:", reason),
      );
    }
  }
}
