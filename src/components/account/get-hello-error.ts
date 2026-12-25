const EXPIRED = "That sign-in took too long or was used before. Try again.";

const MESSAGES: Record<string, string> = {
  access_denied: "You cancelled signing in with hello. Nothing changed.",
  email_is_missing:
    "hello has no confirmed email address for you. Confirm one there, or use your email here.",
  state_mismatch: EXPIRED,
  please_restart_the_process: EXPIRED,
};

export const HELLO_FAILED =
  "Signing in with hello didn't work. Try again, or use your email.";

/**
 * What went wrong at hello, from the address it led back to. Only our own words
 * are shown, never those in the address. It takes them out of it.
 */
export function takeHelloError(): string | null {
  const url = new URL(window.location.href);
  const code = url.searchParams.get("error");
  if (code === null) return null;
  url.searchParams.delete("error");
  window.history.replaceState(window.history.state, "", url);
  return MESSAGES[code] ?? HELLO_FAILED;
}
