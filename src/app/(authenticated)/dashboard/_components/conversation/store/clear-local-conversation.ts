import { clearFirstMessage } from "~/lib/first-message";
import { LOCAL_KEY_PREFIX } from "../contract";
import { forgetEngine } from "./engine";
import { LOGGED_OUT_KEY } from "./lost-session";

/**
 * Removes unsent messages and drafts from this browser and has its other tabs
 * leave the conversation. Call it as soon as someone has logged out, so that the
 * next person to log in here never sees them.
 */
export function clearLocalConversation(): void {
  forgetEngine();
  clearFirstMessage();
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(LOCAL_KEY_PREFIX))
      .forEach((key) => localStorage.removeItem(key));
    localStorage.setItem(LOGGED_OUT_KEY, String(Date.now()));
  } catch {
    // Without storage access nothing was kept either
  }
}
