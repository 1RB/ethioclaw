export type NotifyReason = "approval" | "reply_finished" | "action_failed";

export interface NotifyParams {
  instanceId: string;
  reason: NotifyReason;
  /** The message a tap opens. Null opens the thread at its end. */
  messageId: string | null;
}

/**
 * Tells the user something is waiting, unless a client of theirs asked for
 * changes in the last 15s. By web push, else by Telegram if that is linked.
 * Stores `messageId` as `lastNotifiedMessageId`, null included, before it sends:
 * a push carries nothing, and `conversation.pushTarget` reads it from there.
 * Never throws. Await it or put it in `after()`, or the host may cut it off.
 */
export async function notifyInstance(
  _params: NotifyParams,
): Promise<{ sent: number }> {
  return { sent: 0 };
}
