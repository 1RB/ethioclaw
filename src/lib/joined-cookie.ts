/** Set when hello joined an account that already existed. Not a secret. */
export const JOINED_COOKIE = "ethioclaw-joined";

/** "apps-left" if some connected apps couldn't be disconnected. */
export type Joined = "done" | "apps-left";

/** Returns it once, for the page that tells them what ended. */
export function takeJoined(): Joined | null {
  const match = /(?:^|; )ethioclaw-joined=(done|apps-left)/.exec(
    document.cookie,
  );
  if (!match) return null;
  document.cookie = `${JOINED_COOKIE}=; path=/; max-age=0; samesite=lax`;
  return match[1] === "apps-left" ? "apps-left" : "done";
}
