import { db } from "~/server/clients/db";
import { getVapidKeys } from "./get-vapid-keys";
import type { NotifyParams } from "./notify-instance";
import { sendPush } from "./send-push";

/** Returns how many browsers were reached. */
export async function notifyByPush({
  instanceId,
  reason,
  messageId,
}: NotifyParams): Promise<number> {
  const keys = getVapidKeys();
  if (!keys) return 0;
  const subscriptions = await db.pushSubscription.findMany({
    where: { instanceId },
    select: { id: true, endpoint: true },
  });
  if (subscriptions.length === 0) return 0;

  // The service worker asks for it as soon as the push arrives.
  await db.composioClawInstance.update({
    where: { id: instanceId },
    data: { lastNotifiedMessageId: messageId },
  });

  const results = await Promise.all(
    subscriptions.map(async ({ id, endpoint }) => ({
      id,
      result: await sendPush({
        endpoint,
        keys,
        urgency: reason === "reply_finished" ? "normal" : "high",
      }),
    })),
  );
  const gone = results.filter(({ result }) => result === "gone");
  if (gone.length > 0) {
    await db.pushSubscription.deleteMany({
      where: { id: { in: gone.map(({ id }) => id) } },
    });
  }
  return results.filter(({ result }) => result === "sent").length;
}
