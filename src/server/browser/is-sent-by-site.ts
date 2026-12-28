import { isHostOf } from "./is-host-of";

/**
 * Whether an email came from the site of this page, by the address of its sender.
 * Where that isn't sure it says no, since a code can open the user's account.
 */
export function isSentBySite(sender: string, hostname: string): boolean {
  return isHostOf(sender.split("@").at(-1) ?? "", hostname);
}
