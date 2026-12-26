import { hideSecrets, MIN_ANYWHERE } from "./hide-secrets";
import type { BrowserSession } from "./session-store";

/**
 * Hides what the user typed privately in something the open page says. A short
 * code only on the sites that got it: another one could list all codes there are,
 * and the hidden one would be the right one.
 */
export function hideOnPage(
  { page, secrets }: BrowserSession,
  text: string,
): string {
  const { protocol, origin } = new URL(page.url());
  const isElsewhere = (sites: Set<string>) =>
    /^https?:$/.test(protocol) && !sites.has(origin);
  const known = [...secrets].flatMap(([secret, sites]) =>
    secret.length < MIN_ANYWHERE && isElsewhere(sites) ? [] : [secret],
  );
  return hideSecrets(known, text);
}
