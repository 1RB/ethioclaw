import type { ElementHandle } from "playwright-core";
import { hideOnPage } from "./hide-on-page";
import type { BrowserSession, Pointer } from "./session-store";

const MAX_CHARS = 90;
const LOOKUP_MS = 1_000;
/** For someone who watches to see the pointer arrive before the page changes. */
const ARRIVE_MS = 250;

/** Says what happens now to whoever watches. */
export function sayDoing(session: BrowserSession, text: string): void {
  const line = hideOnPage(session, text).replace(/\s+/g, " ").trim();
  session.doing =
    line.length > MAX_CHARS ? `${line.slice(0, MAX_CHARS - 1)}…` : line;
}

export async function movePointer(
  session: BrowserSession,
  pointer: Pointer,
): Promise<void> {
  session.pointer = pointer;
  if (!session.screen) return;
  await new Promise((resolve) => setTimeout(resolve, ARRIVE_MS));
}

/** To the middle of an element, wherever it is. */
export async function pointAt(
  session: BrowserSession,
  handle: ElementHandle<Node>,
  isPress = true,
): Promise<void> {
  try {
    await (handle as ElementHandle<Element>).scrollIntoViewIfNeeded({
      timeout: LOOKUP_MS,
    });
    const box = await handle.boundingBox();
    if (!box) return;
    await movePointer(session, {
      x: Math.round(box.x + box.width / 2),
      y: Math.round(box.y + box.height / 2),
      isPress,
    });
  } catch {
    // Only for show.
  }
}
