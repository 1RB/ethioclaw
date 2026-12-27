import { receiveMessage } from "~/server/api/routers/trustclaw/agent/conversation/receive-message";
import { runUntilDone } from "~/server/api/routers/trustclaw/agent/conversation/run-until-done";
import { withInstanceLock } from "~/server/api/routers/trustclaw/agent/conversation/with-instance-lock";
import type { TelegramMessage } from "./_telegram-webhook.schema";
import type { TelegramMedia } from "./get-telegram-media";
import { receiveTelegramMedia } from "./receive-telegram-media";

/** For the other photos of an album to arrive, so that one reply sees them all. */
const ALBUM_WAIT_MS = 2_000;

export type TelegramText = Pick<
  TelegramMessage,
  | "message_id"
  | "chat"
  | "date"
  | "edit_date"
  | "forward_origin"
  | "media_group_id"
> & { text: string; media: TelegramMedia | null };

export function getTelegramId({ chat, message_id }: TelegramText): string {
  return `tg-${chat.id}-${message_id}`;
}

interface StoreOptions {
  id?: string;
  correctionNote?: string;
}

/**
 * Stores a message from Telegram. Returns what starts the run that answers it,
 * or null if a run is alive that will.
 */
export async function storeTelegramMessage(
  instanceId: string,
  message: TelegramText,
  { id = getTelegramId(message), correctionNote }: StoreOptions = {},
): Promise<(() => Promise<void>) | null> {
  const runId = crypto.randomUUID();
  const isForwarded = message.forward_origin !== undefined;
  const { fileIds, note } = await receiveTelegramMedia(instanceId, id, message);
  // They were told already that it couldn't be taken.
  if (!message.text.trim() && fileIds.length === 0) return null;
  const result = await withInstanceLock(instanceId, (tx, instance) =>
    receiveMessage(
      tx,
      instance,
      {
        id,
        text: message.text,
        source: "telegram",
        correctionNote,
        files: fileIds,
        isVoice: message.media?.isVoice === true && !isForwarded,
        fileNote: note,
        isForwarded,
      },
      runId,
    ),
  );
  return result.status === "stored" && result.isClaimed
    ? async () => {
        if (message.media_group_id) {
          await new Promise((resolve) => setTimeout(resolve, ALBUM_WAIT_MS));
        }
        await runUntilDone(instanceId, runId);
      }
    : null;
}
