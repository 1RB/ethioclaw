import type { Locator } from "playwright-core";
import { requireOwnControl, type BrowserSession } from "./session-store";

/** A button can be drawn a moment before it works. */
export const PRESS_LIMIT_MS = 15_000;
/** How often it looks whether the user took over while a button isn't ready. */
const LOOK_MS = 500;

/**
 * Clicks an element once it can be clicked. Playwright waits for that by itself,
 * but it would still click after the user took over in the meantime.
 */
export async function pressWhenReady(
  session: BrowserSession,
  target: Locator,
  { timeoutMs, clickCount = 1 }: { timeoutMs: number; clickCount?: number },
): Promise<void> {
  const endsAt = Date.now() + timeoutMs;
  for (;;) {
    requireOwnControl(session);
    try {
      await target.click({ trial: true, timeout: LOOK_MS });
      break;
    } catch (error) {
      if (Date.now() + LOOK_MS > endsAt) throw error;
    }
  }
  requireOwnControl(session);
  await target.click({
    clickCount,
    timeout: Math.max(LOOK_MS, endsAt - Date.now()),
  });
}
