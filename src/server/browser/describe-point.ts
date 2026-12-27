import type { ElementHandle } from "playwright-core";
import { withTimeout } from "~/server/with-timeout";
import { BrowserError } from "./browser-error";
import { describeHandle, type ElementDescription } from "./describe-element";
import { hideOnPage } from "./hide-on-page";
import { refuseHiddenCheck } from "./person-check";
import type { BrowserSession } from "./session-store";

const LIMIT_MS = 5_000;
const MAX_FRAMES = 5;
const MAX_TITLE = 60;

export interface Point {
  x: number;
  y: number;
}

/** Runs in the page. The control around it says more than an icon within one. */
function findAt({ x, y }: Point): Element {
  let element = document.elementFromPoint(x, y);
  while (element?.shadowRoot) {
    const inner = element.shadowRoot.elementFromPoint(x, y);
    if (!inner || inner === element) break;
    element = inner;
  }
  return (
    element?.closest(
      "a[href], button, input, select, textarea, label, summary, [role=button], [role=link], [role=menuitem], [role=option], [role=tab], [role=checkbox], [role=radio], [role=switch], [contenteditable=true]",
    ) ??
    element ??
    document.documentElement
  );
}

/** Where the content of a frame begins within its element. */
function readInset(node: Node): Point {
  const element = node as HTMLElement;
  const { paddingLeft, paddingTop } = getComputedStyle(element);
  return {
    x: element.clientLeft + parseFloat(paddingLeft),
    y: element.clientTop + parseFloat(paddingTop),
  };
}

/** The control at a place on the screen, also within a frame. */
export async function findHandle(
  { page }: BrowserSession,
  point: Point,
): Promise<ElementHandle<Element>> {
  let frame = page.mainFrame();
  let at = point;
  for (let depth = 0; depth < MAX_FRAMES; depth++) {
    const handle = (await frame.evaluateHandle(findAt, at)).asElement();
    if (!handle) break;
    const inner = await handle.contentFrame();
    if (!inner) return handle;
    const [box, inset] = await Promise.all([
      handle.boundingBox(),
      handle.evaluate(readInset),
    ]);
    if (!box) return handle;
    at = { x: point.x - box.x - inset.x, y: point.y - box.y - inset.y };
    frame = inner;
  }
  throw new Error("Nothing is there");
}

/** Whether the page has any words for it. A drawing has none. */
export function isNamed({ text }: Pick<ElementDescription, "text">): boolean {
  return !text.startsWith("spot at ");
}

/**
 * What is at a place on the screen, in the page's own words. For a drawing that is
 * only the place and the title of the page.
 */
export async function describePoint(
  session: BrowserSession,
  point: Point,
): Promise<ElementDescription> {
  const describe = async (): Promise<ElementDescription> => {
    await refuseHiddenCheck(session.page, async (frame) => {
      const box = await (await frame.frameElement()).boundingBox();
      if (!box) return false;
      const isAcross = point.x >= box.x && point.x <= box.x + box.width;
      return isAcross && point.y >= box.y && point.y <= box.y + box.height;
    });
    const element = await describeHandle(
      session,
      await findHandle(session, point),
    );
    if (!/^\w+ ""/.test(element.text)) return element;
    const title = hideOnPage(session, await session.page.title());
    return {
      ...element,
      text: `spot at ${point.x}, ${point.y} on "${title.slice(0, MAX_TITLE)}"`,
    };
  };
  try {
    return await withTimeout(describe(), LIMIT_MS, "It doesn't answer");
  } catch (error) {
    if (error instanceof BrowserError) throw error;
    throw new BrowserError(
      "The page doesn't say what is there. Take a screenshot again.",
    );
  }
}
