import type { Page } from "playwright-core";
import { withTimeout } from "~/server/with-timeout";
import { BrowserError } from "./browser-error";
import { closeOtherTabs, showPage, type BrowserSession } from "./session-store";

const NAVIGATION_LIMIT_MS = 30_000;
/** For a file to be announced after the page said that it is one. */
const DOWNLOAD_MS = 1_500;
/** For a page to show that it doesn't hang. */
const ANSWER_LIMIT_MS = 1_500;

function checkAddress(url: string): void {
  const { protocol, username, password } = new URL(url);
  if (!/^https?:$/.test(protocol) || username || password) {
    throw new BrowserError("Only http and https addresses can be opened.");
  }
}

/** Loads an address in a tab. What turns out to be a file is downloaded. */
export async function load(
  { downloads }: BrowserSession,
  page: Page,
  url: string,
): Promise<void> {
  checkAddress(url);
  const before = downloads.length;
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
    if (/Download is starting|ERR_ABORTED/.test(reason)) {
      await new Promise((resolve) => setTimeout(resolve, DOWNLOAD_MS));
      if (downloads.length > before) return;
    }
    throw new BrowserError("The page didn't load.");
  }
}

/** Whether the open tab can go on to another page, so that Back leads to this one. */
async function canLeave({
  page,
  views,
  heldViews,
}: BrowserSession): Promise<boolean> {
  if (page.isClosed() || heldViews.has(views.get(page) ?? "")) return false;
  return withTimeout(
    page.evaluate(() => true),
    ANSWER_LIMIT_MS,
    "The page hangs",
  ).catch(() => false);
}

/**
 * Opens an address in the tab that is shown. It gets a tab of its own if that one
 * hangs, or has something that waits for approval.
 */
export async function goTo(
  session: BrowserSession,
  url: string,
): Promise<void> {
  checkAddress(url);
  if (await canLeave(session)) {
    await load(session, session.page, url);
    closeOtherTabs(session);
    return;
  }
  const before = session.page;
  const page = await session.context.newPage();
  showPage(session, page);
  const { downloads } = session;
  const count = downloads.length;
  await load(session, page, url);
  const isFile = downloads.length > count && page.url() === "about:blank";
  if (isFile && !before.isClosed()) {
    // Nothing is shown for a file, so the page it came from stays.
    showPage(session, before);
    page.close().catch(() => undefined);
    return;
  }
  closeOtherTabs(session);
}
