import { env } from "~/env";
import { readVapidKeys, type VapidKeys } from "./read-vapid-keys";

let keys: VapidKeys | null | undefined;

/** Null while push isn't set up on this server, or is set up wrongly. */
export function getVapidKeys(): VapidKeys | null {
  if (keys !== undefined) return keys;
  try {
    keys = readVapidKeys({
      publicKey: env.VAPID_PUBLIC_KEY,
      privateKey: env.VAPID_PRIVATE_KEY,
      subject: env.VAPID_SUBJECT,
    });
  } catch (error) {
    console.error(
      "[push] notifications are off, the VAPID keys can't be used:",
      error instanceof Error ? error.message : "unreadable",
    );
    keys = null;
  }
  return keys;
}
