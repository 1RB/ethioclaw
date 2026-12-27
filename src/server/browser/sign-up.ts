import moment from "moment";
import type { DescribedFill } from "./browser-call.schema";
import { isHostOf } from "./is-host-of";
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

function getHost(address: string): string | null {
  if (!URL.canParse(address)) return null;
  const { protocol, hostname } = new URL(address);
  return /^https?:$/.test(protocol) ? hostname : null;
}

/** Remembers for a while that the user is being signed up on this site. */
export function noteSignUp(
  { signUps }: BrowserSession,
  form: DescribedFill,
): void {
  const host = getHost(form.page);
  if (host && isSignUp(form)) signUps.set(host, moment().valueOf());
}

/** The same for a button on its own, such as the one after the last question. */
export function noteSignUpPress(
  { signUps, page }: BrowserSession,
  element: string,
): void {
  const host = getHost(page.url());
  if (host && SIGN_UP.test(element)) signUps.set(host, moment().valueOf());
}

/**
 * Whether the assistant filled in a form to sign up on this site a moment ago, in
 * this session. Its confirmation link and code then need no one to type them.
 */
export function isSigningUp(session: BrowserSession, host: string): boolean {
  const cutoff = moment().subtract(LIMIT_MINUTES, "minutes").valueOf();
  return [...session.signUps].some(
    ([page, since]) => since > cutoff && isHostOf(host, page),
  );
}

/** The same for the session that is open by this key. */
export function isSigningUpAt(key: string, url: URL): boolean {
  const session = findSession(key);
  return !!session && isSigningUp(session, url.hostname);
}
