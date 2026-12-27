import type { ElementHandle, Frame } from "playwright-core";
import { withTimeout } from "~/server/with-timeout";
import { BrowserError } from "./browser-error";
import { describeHandle, type ElementDescription } from "./describe-element";
import { refuseHiddenCheck } from "./person-check";
import type { BrowserSession } from "./session-store";

const LIMIT_MS = 5_000;

/** Runs in the page. */
function getFocused(): Element {
  let element = document.activeElement;
  while (element?.shadowRoot?.activeElement) {
    element = element.shadowRoot.activeElement;
  }
  return element ?? document.documentElement;
}

async function findFocused(frame: Frame): Promise<ElementHandle<Element>> {
  const handle = (await frame.evaluateHandle(getFocused)).asElement();
  if (!handle) throw new Error("Nothing has the focus");
  const inner = await handle.contentFrame();
  return inner ? findFocused(inner) : handle;
}

/** What keys go to now, which is the page itself if nothing has the focus. */
export async function describeFocus(
  session: BrowserSession,
): Promise<ElementDescription> {
  const describe = async (): Promise<ElementDescription> => {
    await refuseHiddenCheck(session.page, (frame) =>
      frame.evaluate(() => document.hasFocus()),
    );
    const handle = await findFocused(session.page.mainFrame());
    const element = await describeHandle(session, handle);
    return /^(body|html)$/.test(element.tag)
      ? { ...element, text: "the page itself" }
      : element;
  };
  try {
    return await withTimeout(describe(), LIMIT_MS, "It doesn't answer");
  } catch (error) {
    if (error instanceof BrowserError) throw error;
    throw new BrowserError("The page doesn't answer. Look at it again.");
  }
}
