const KEY = "ethioclaw:connecting";
/** For when storage is blocked. It lasts if the page does. */
let memory: string | null = null;

/** The reply whose card led this tab to an app's sign-in. */
export function readConnectingCard(): string | null {
  try {
    return sessionStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

export function setConnectingCard(replyId: string | null): void {
  memory = replyId;
  try {
    if (replyId) sessionStorage.setItem(KEY, replyId);
    else sessionStorage.removeItem(KEY);
  } catch {
    // Kept in memory
  }
}
