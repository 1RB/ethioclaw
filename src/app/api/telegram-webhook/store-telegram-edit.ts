import moment from "moment";
import { editMessage } from "~/server/api/routers/conversation/edit-message";
import { answerWaiting } from "~/server/api/routers/trustclaw/agent/conversation/answer-waiting";
import {
  getTelegramId,
  storeTelegramMessage,
  type TelegramText,
} from "./store-telegram-message";

const CORRECTION_NOTE =
  "They edited an earlier message on Telegram, and this is its new text. The earlier version may have been acted on already, and nothing was undone. Say what was already done, then offer the fix.";

/**
 * Applies an edit made on Telegram, which allows it for longer than we do. One
 * that comes too late, or whose message was never stored, is a new message that
 * says so. Returns what answers it, or null if nothing has to.
 */
export async function storeTelegramEdit(
  instanceId: string,
  message: TelegramText,
): Promise<(() => Promise<void>) | null> {
  const id = getTelegramId(message);
  const editedAt = message.edit_date ?? message.date;
  const { outcome } = await editMessage({
    instanceId,
    id,
    text: message.text,
    editedAt: moment.unix(editedAt).toDate(),
  });

  switch (outcome) {
    case "unchanged":
    case "swapped":
      return null;
    case "rerun":
    case "correction":
      return () => answerWaiting(instanceId);
    case "too_late":
    case "not_found":
      // Its photo or file arrived with the earlier version.
      return storeTelegramMessage(
        instanceId,
        { ...message, media: null },
        {
          id: `${id}-edit-${editedAt}`,
          correctionNote: CORRECTION_NOTE,
        },
      );
  }
}
