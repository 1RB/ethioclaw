import { isAppInUse } from "./is-app-in-use";
import { notifyByPush } from "./notify-by-push";
import { notifyByTelegram } from "./notify-by-telegram";

export type NotifyReason = "approval" | "reply_finished" | "action_failed";

export interface NotifyParams {
  instanceId: string;
  reason: NotifyReason;
  /** The message a tap opens. Null opens the thread at its end. */
  messageId: string | null;
}

/**
 * Tells the user something is waiting, unless a client of theirs is asking for
 * changes. By web push, else by Telegram if that is linked. Stores `messageId`
 * as `lastNotifiedMessageId`, null included, before it sends: a push carries
 * nothing, and `conversation.pushTarget` reads it from there.
 * Never throws. It can take 20s, since it waits to see whether an app that was
 * just open still is. So put it in `after()`, never in the way of an answer.
 */
export async function notifyInstance(
  params: NotifyParams,
): Promise<{ sent: number }> {
  try {
    if (await isAppInUse(params.instanceId)) return { sent: 0 };
    const pushed = await notifyByPush(params);
    return { sent: pushed > 0 ? pushed : await notifyByTelegram(params) };
  } catch (error) {
    console.error(
      "[push] notifying failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { sent: 0 };
  }
}
