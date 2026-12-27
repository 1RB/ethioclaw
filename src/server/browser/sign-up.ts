import moment from "moment";
import type { DescribedFill } from "./browser-call.schema";
import { getSite, getSiteOfUrl } from "./get-site";
import { findSession, type BrowserSession } from "./session-store";

const LIMIT_MINUTES = 60;

const SIGN_UP =
  /\b(sign[ -]?up|register|registration|join( now| free)?|get started|create( an| my| your)?( new| free)? account|open an account)\b|ይመዝገቡ|መመዝገብ|ተመዝገብ/i;

/** Whether a form makes an account, by the words of its button or its fields. */
function isSignUp({ page, submit = "", fields }: DescribedFill): boolean {
  return (
    fields.some(({ private: asked }) => asked?.kind === "new-password") ||
    SIGN_UP.test(submit) ||
    (URL.canParse(page) &&
      /\/(sign-?up|register|registration|join)\b/i.test(new URL(page).pathname))
  );
}

/** Remembers for a while that the user is being signed up on this site. */
export function noteSignUp(
  { signUps }: BrowserSession,
  form: DescribedFill,
): void {
  const site = getSiteOfUrl(form.page);
  if (site && isSignUp(form)) signUps.set(site, moment().valueOf());
}

/** The same for a button on its own, such as the one after the last question. */
export function noteSignUpPress(
  { signUps, page }: BrowserSession,
  element: string,
): void {
  const site = getSiteOfUrl(page.url());
  if (site && SIGN_UP.test(element)) signUps.set(site, moment().valueOf());
}

/**
 * Whether the assistant filled in a form to sign up on this site a moment ago, in
 * this session. Its confirmation link and code then need no one to type them.
 */
export function isSigningUp(session: BrowserSession, host: string): boolean {
  const since = session.signUps.get(getSite(host));
  return (
    since !== undefined &&
    moment(since).add(LIMIT_MINUTES, "minutes").isAfter(moment())
  );
}

/** The same for the session that is open by this key. */
export function isSigningUpAt(key: string, url: URL): boolean {
  const session = findSession(key);
  return !!session && isSigningUp(session, url.hostname);
}
