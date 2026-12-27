import { getSite } from "./get-site";

/** Such as "in.th", under which strangers may have names side by side. */
const MAY_BE_SHARED = /^[^.]{1,4}\.[a-z]{2}$/;

/**
 * Whether an email came from the site of this page, by the address of its sender.
 * Where that isn't sure it says no, since a code can open the user's account.
 */
export function isSentBySite(sender: string, hostname: string): boolean {
  const from = sender.split("@").at(-1)?.toLowerCase() ?? "";
  const host = hostname.toLowerCase();
  const site = getSite(host);
  if (!from.includes(".") || site !== getSite(from)) return false;
  if (!MAY_BE_SHARED.test(site) || from === host) return true;
  const [short, long] = from.length < host.length ? [from, host] : [host, from];
  return short !== site && long.endsWith(`.${short}`);
}
