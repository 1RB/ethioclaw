import { LOCAL_KEY_PREFIX } from "../contract";

/**
 * Removes unsent messages and drafts from this browser. Call it before logging
 * out, so that the next person to log in here never sees them.
 */
export function clearLocalConversation(): void {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(LOCAL_KEY_PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // Without storage access nothing was kept either
  }
}
