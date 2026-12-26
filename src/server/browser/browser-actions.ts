import type { Page } from "playwright-core";
import { BrowserError } from "./browser-error";
import type {
  ClickInput,
  DescribedClick,
  DescribedFill,
  FillInput,
} from "./browser-call.schema";
import { checkValue, YES } from "./check-value";
import { describeElement, type ElementDescription } from "./describe-element";
import { readPage } from "./read-page";
import { showPage, withSession, type BrowserSession } from "./session-store";

const NAVIGATION_LIMIT_MS = 30_000;
/** For a click to open a tab, if it does. */
const NEW_TAB_MS = 700;

type Output = Record<string, unknown>;

async function goTo(session: BrowserSession, url: string): Promise<void> {
  const { context } = session;
  const { protocol, username, password } = new URL(url);
  if (!/^https?:$/.test(protocol) || username || password) {
    throw new BrowserError("Only http and https addresses can be opened.");
  }
  // In a tab of its own, since the one before may hang for good.
  const page = await context.newPage();
  showPage(session, page);
  for (const other of context.pages()) {
    if (other !== page) other.close().catch(() => undefined);
  }
  try {
    await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: NAVIGATION_LIMIT_MS,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "";
    if (reason.includes("ERR_TUNNEL_CONNECTION_FAILED")) {
      throw new BrowserError("That site doesn't exist or can't be opened.");
    }
    if (reason.includes("Download is starting")) {
      throw new BrowserError("That is a file to download, not a page.");
    }
    throw new BrowserError("The page didn't load.");
  }
}

/** Does something on the page, and goes on in the tab it opened, if any. */
async function act(
  session: BrowserSession,
  work: (page: Page) => Promise<void>,
): Promise<Output> {
  const { page, context } = session;
  const before = new Set(context.pages());
  await work(page);
  await new Promise((resolve) => setTimeout(resolve, NEW_TAB_MS));
  const opened = context.pages().find((other) => !before.has(other));
  if (opened) {
    await opened.waitForLoadState("domcontentloaded").catch(() => undefined);
  }
  const shown = [opened, page, ...context.pages()].find(
    (candidate) => candidate && !candidate.isClosed(),
  );
  if (shown) showPage(session, shown);
  try {
    return await readPage(session);
  } catch {
    // The action itself went through.
    return {
      successful: true,
      note: "This was done, but the page after it couldn't be read. Look at it again.",
    };
  }
}

export function openPage(key: string, url: string): Promise<Output> {
  return withSession(key, { canCreate: true }, async (session) => {
    await goTo(session, url);
    return readPage(session);
  });
}

export function lookAtPage(key: string, from?: number): Promise<Output> {
  return withSession(key, { canCreate: false }, (session) =>
    readPage(session, from),
  );
}

export interface LinkTarget {
  url: string;
  /** What the link says. */
  text: string;
}

/** Where a link leads. Going there doesn't press it, so nothing else happens. */
export function findLink(key: string, ref: string): Promise<LinkTarget> {
  return withSession(key, { canCreate: false }, async ({ page }) => {
    const { href, text } = await describeElement(page, ref);
    if (!href) {
      throw new BrowserError(`${text} isn't a link. Use browser_click for it.`);
    }
    return { url: href, text };
  });
}

/** Adds what is to be clicked, in words that come from the page itself. */
export function describeClick(
  key: string,
  { ref, thought }: ClickInput,
): Promise<DescribedClick> {
  return withSession(key, { canCreate: false }, async ({ page, view }) => ({
    thought,
    page: page.url(),
    element: (await describeElement(page, ref)).text,
    ref,
    view,
  }));
}

export function describeFill(
  key: string,
  { fields, submitRef, thought }: FillInput,
): Promise<DescribedFill> {
  return withSession(key, { canCreate: false }, async ({ page, view }) => {
    const described: DescribedFill["fields"] = [];
    for (const { ref, value } of fields) {
      const element = await describeElement(page, ref);
      checkValue(element, value);
      described.push({ field: element.text, value, ref });
    }
    return {
      thought,
      page: page.url(),
      fields: described,
      ...(submitRef && {
        submit: (await describeElement(page, submitRef)).text,
        submitRef,
      }),
      view,
    };
  });
}

/** What was approved has to be what is there now. */
async function requireSame(
  { page, view }: BrowserSession,
  asked: { page: string; view: string },
  elements: Array<{ ref: string; text: string }>,
): Promise<void> {
  const changed = new BrowserError(
    "The page has changed since, so nothing was done. Look at it again.",
  );
  if (page.url() !== asked.page || view !== asked.view) throw changed;
  for (const { ref, text } of elements) {
    if ((await describeElement(page, ref)).text !== text) throw changed;
  }
}

/** Told right before something on the page changes. */
type OnStart = () => void;

export function clickElement(
  key: string,
  call: DescribedClick,
  onStart: OnStart,
): Promise<Output> {
  return withSession(key, { canCreate: false }, async (session) => {
    await requireSame(session, call, [{ ref: call.ref, text: call.element }]);
    onStart();
    return act(session, (page) => page.getByRef(call.ref).click());
  });
}

export function fillFields(
  key: string,
  call: DescribedFill,
  onStart: OnStart,
): Promise<Output> {
  const { fields, submit, submitRef } = call;
  return withSession(key, { canCreate: false }, async (session) => {
    await requireSame(session, call, [
      ...fields.map(({ ref, field }) => ({ ref, text: field })),
      ...(submitRef && submit ? [{ ref: submitRef, text: submit }] : []),
    ]);
    // Again, since the values can be changed on the card.
    const steps: Array<{
      ref: string;
      value: string;
      element: ElementDescription;
    }> = [];
    for (const { ref, value } of fields) {
      const element = await describeElement(session.page, ref);
      checkValue(element, value);
      steps.push({ ref, value, element });
    }
    onStart();
    return act(session, async (page) => {
      for (const { ref, value, element } of steps) {
        const target = page.getByRef(ref);
        if (element.tag === "select") {
          await target.selectOption({ label: value });
        } else if (element.type === "radio") await target.check();
        else if (element.type === "checkbox") {
          await target.setChecked(YES.test(value));
        } else await target.fill(value);
      }
      if (submitRef) await page.getByRef(submitRef).click();
    });
  });
}
