import { createVapidHeader } from "./create-vapid-header";
import { isPushEndpoint } from "./is-push-endpoint";
import type { VapidKeys } from "./read-vapid-keys";

const TIMEOUT_MS = 5_000;
/** As long as an approval stays open. After that the news is old. */
const KEEP_SECONDS = 72 * 60 * 60;

interface SendPushParams {
  endpoint: string;
  keys: VapidKeys;
  urgency: "normal" | "high";
}

/**
 * Wakes one browser. The push carries nothing, so there is nothing to encrypt
 * and the push service learns nothing. "gone" means the browser unsubscribed.
 */
export async function sendPush({
  endpoint,
  keys,
  urgency,
}: SendPushParams): Promise<"sent" | "gone" | "failed"> {
  if (!isPushEndpoint(endpoint)) return "gone";
  const { host } = new URL(endpoint);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: createVapidHeader(endpoint, keys),
        TTL: String(KEEP_SECONDS),
        Urgency: urgency,
        // A device that was off gets one notice, not one for each it missed.
        Topic: "update",
      },
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    await response.body?.cancel();
    if (response.ok) return "sent";
    if (response.status === 404 || response.status === 410) return "gone";
    console.error(`[push] ${host} answered ${response.status}`);
  } catch (error) {
    console.error(
      `[push] ${host} couldn't be reached:`,
      error instanceof Error ? error.name : "unknown error",
    );
  }
  return "failed";
}
