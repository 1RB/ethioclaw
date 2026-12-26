import { receiveMessage } from "~/server/api/routers/trustclaw/agent/conversation/receive-message";
import { runUntilDone } from "~/server/api/routers/trustclaw/agent/conversation/run-until-done";
import { withInstanceLock } from "~/server/api/routers/trustclaw/agent/conversation/with-instance-lock";
import type { TelegramMessage } from "./_telegram-webhook.schema";

export type TelegramText = Pick<
  TelegramMessage,
  "message_id" | "chat" | "date" | "edit_date"
> & { text: string };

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
  const result = await withInstanceLock(instanceId, (tx, instance) =>
    receiveMessage(
      tx,
      instance,
      { id, text: message.text, source: "telegram", correctionNote },
      runId,
    ),
  );
  return result.status === "stored" && result.isClaimed
    ? () => runUntilDone(instanceId, runId)
    : null;
}
