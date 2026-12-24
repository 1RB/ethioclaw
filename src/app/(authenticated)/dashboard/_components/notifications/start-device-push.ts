import type { SubscribePushInput } from "~/server/api/routers/conversation/subscribePush.schema";
import { getDeviceSubscription } from "./read-device-push";
import { stopDevicePush } from "./stop-device-push";

/** Needs the permission. Returns what the server has to know of the subscription. */
export async function startDevicePush(
  publicKey: string,
): Promise<SubscribePushInput> {
  await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
  const { pushManager } = await navigator.serviceWorker.ready;

  let subscription = await getDeviceSubscription(publicKey);
  if (!subscription) {
    // One made with an older key would be refused, and stands in the way
    await stopDevicePush();
    subscription = await pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: publicKey,
    });
  }

  const { endpoint, keys } = subscription.toJSON();
  return {
    endpoint: endpoint ?? "",
    keys: { p256dh: keys?.p256dh ?? "", auth: keys?.auth ?? "" },
  };
}
