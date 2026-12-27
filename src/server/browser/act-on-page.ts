import type { Page } from "playwright-core";
import { BrowserError } from "./browser-error";
import { describeElement, type ElementDescription } from "./describe-element";
import { hideOnPage } from "./hide-on-page";
import { readPage } from "./read-page";
import {
  requireOwnControl,
  showPage,
  type BrowserSession,
} from "./session-store";
import { tellBesides } from "./tell-besides";

/** For a click to open a tab, if it does. */
const NEW_TAB_MS = 700;

export type Output = Record<string, unknown>;

/** Told right before something on the page changes. */
export type OnStart = () => void;

/** How the page is afterwards, as an outline unless told otherwise. */
type Look = (session: BrowserSession) => Promise<Output>;

/** Without what the user typed privately. */
export function getAddress(session: BrowserSession): string {
  return hideOnPage(session, session.page.url());
}

/** Does something on the page, and goes on in the tab it opened, if any. */
export async function act(
  session: BrowserSession,
  work: (page: Page) => Promise<void>,
  look: Look = readPage,
): Promise<Output> {
  const { page, context } = session;
  const before = new Set(context.pages());
  requireOwnControl(session);
  await work(page);
  await new Promise((resolve) => setTimeout(resolve, NEW_TAB_MS));
  // Which tab is shown is up to them then.
  requireOwnControl(session);
  const opened = context.pages().find((other) => !before.has(other));
  if (opened) {
    await opened.waitForLoadState("domcontentloaded").catch(() => undefined);
  }
  const shown = [opened, page, ...context.pages()].find(
    (candidate) => candidate && !candidate.isClosed(),
  );
  if (shown) showPage(session, shown);
  const besides = await tellBesides(session);
  try {
    return { ...(await look(session)), ...besides };
  } catch {
    // The action itself went through.
    return {
      successful: true,
      ...besides,
      note: "This was done, but the page after it couldn't be read. Look at it again.",
    };
  }
}

export const CHANGED =
  "The page has changed since, so nothing was done. Look at it again.";

/**
 * Goes back to the tab that something was asked for on, and makes sure that the
 * very same document is still there.
 */
export function requireSamePage(
  session: BrowserSession,
  asked: { page: string; view: string },
): void {
  const { context, views } = session;
  const tab = context.pages().find((page) => views.get(page) === asked.view);
  if (!tab) throw new BrowserError(CHANGED);
  showPage(session, tab);
  // Something they typed since is hidden by now.
  if (getAddress(session) !== hideOnPage(session, asked.page)) {
    throw new BrowserError(CHANGED);
  }
}

/**
 * What was approved has to be what is there now. Returns those elements, in the
 * same order.
 */
export async function requireSame(
  session: BrowserSession,
  asked: { page: string; view: string },
  elements: Array<{ ref: string; text: string }>,
): Promise<ElementDescription[]> {
  requireSamePage(session, asked);
  const found: ElementDescription[] = [];
  for (const { ref, text } of elements) {
    const element = await describeElement(session, ref);
    if (element.text !== hideOnPage(session, text)) {
      throw new BrowserError(CHANGED);
    }
    found.push(element);
  }
  return found;
}
