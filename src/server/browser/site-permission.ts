import moment from "moment";
import { findSession, type BrowserSession } from "./session-store";

const LIMIT_MINUTES = 60;

/**
 * Remembers that the user approved something on this page's site, for the open
 * browser session only. It ends with the session, or an hour after the last yes.
 */
export function allowSite(key: string, page: string): void {
  if (!URL.canParse(page)) return;
  const { protocol, origin } = new URL(page);
  if (!/^https?:$/.test(protocol)) return;
  findSession(key)?.allowedSites.set(
    origin,
    moment().add(LIMIT_MINUTES, "minutes").valueOf(),
  );
}

export function isSiteAllowed(
  { allowedSites }: BrowserSession,
  origin: string,
): boolean {
  return moment().isBefore(allowedSites.get(origin) ?? 0);
}
