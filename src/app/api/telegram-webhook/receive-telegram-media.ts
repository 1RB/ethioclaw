import { env } from "~/env";
import { db } from "~/server/clients/db";
import { sendTelegramMessage } from "~/server/clients/telegram";
import { getTelegramFile } from "~/server/clients/telegram-files";
import { FileError } from "~/server/files/file-error";
import { saveFile } from "~/server/files/save-file";
import type { TelegramText } from "./store-telegram-message";

/** What Telegram lets a bot fetch. */
const MAX_BYTES = 20 * 1024 * 1024;

const TOO_LARGE = "Telegram only lets me open files up to 20 MB.";

interface ReceivedMedia {
  fileIds: string[];
  /** For the assistant, if something came that couldn't be taken. */
  note?: string;
}

/**
 * Stores the photo or file of a message. If that isn't possible, the user is told
 * at once and what they wrote with it still counts. Throws if trying again helps.
 */
export async function receiveTelegramMedia(
  instanceId: string,
  messageId: string,
  { chat, media }: TelegramText,
): Promise<ReceivedMedia> {
  if (!media) return { fileIds: [] };
  // Telegram sends an update again until it hears that it arrived.
  if ((await db.message.count({ where: { id: messageId } })) > 0) {
    return { fileIds: [] };
  }
  try {
    if ((media.size ?? 0) > MAX_BYTES) throw new FileError(TOO_LARGE);
    const bytes = await getTelegramFile(media.telegramFileId);
    if (!bytes) throw new FileError(TOO_LARGE);
    const { fileId } = await saveFile(instanceId, {
      name: media.name,
      mediaType: media.mediaType,
      bytes,
      origin: "user",
      // The message does so once it is stored.
      isAttached: false,
    });
    return { fileIds: [fileId] };
  } catch (error) {
    if (!(error instanceof FileError)) throw error;
    await sendTelegramMessage(
      String(chat.id),
      `I couldn't take "${media.name}". ${error.message} You can try it in the app: ${env.NEXT_PUBLIC_APP_URL}/dashboard`,
    ).catch((reason) =>
      console.error("[telegram-webhook] answering failed:", reason),
    );
    return {
      fileIds: [],
      note: `They sent the file "${media.name}" with this, but it couldn't be taken: ${error.message} They were told.`,
    };
  }
}
