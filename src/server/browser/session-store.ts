import {
  chromium,
  type Browser,
  type BrowserContext,
  type Page,
} from "playwright-core";
import { env } from "~/env";
import { withTimeout } from "~/server/with-timeout";
import { BrowserError } from "./browser-error";
import { hideOnPage } from "./hide-on-page";

const CONNECT_LIMIT_MS = 10_000;
const ACTION_LIMIT_MS = 15_000;
/** A page can hang in ways that Playwright waits for without an end. */
const WORK_LIMIT_MS = 100_000;
/** Long enough to decide a card about the page that is open. */
const IDLE_LIMIT_MS = 20 * 60_000;
const REAP_MS = 60_000;
const MAX_SESSIONS = 8;

export interface BrowserSession {
  context: BrowserContext;
  page: Page;
  /** Names the document that is shown. Another one, or a reload, has another. */
  view: string;
  /** Addresses of links that were on a page, which are safe to open. */
  links: Set<string>;
  /** What the user typed privately, and the sites that got it. */
  secrets: Map<string, Set<string>>;
  /** Tabs whose fields still hold some of it. */
  privatePages: WeakSet<Page>;
  usedAt: number;
  /** The end of whatever was asked last. One thing happens at a time. */
  queue: Promise<unknown>;
  waiting: number;
}

interface BrowserState {
  browser: Promise<Browser> | null;
  /** By key, see `getSessionKey`. */
  sessions: Map<string, BrowserSession>;
  opening: Map<string, Promise<BrowserSession>>;
}

// Shared by all routes of the process, which are bundled apart.
const globalForBrowser = globalThis as typeof globalThis & {
  browserState: BrowserState | undefined;
};

function getState(): BrowserState {
  if (!globalForBrowser.browserState) {
    globalForBrowser.browserState = {
      browser: null,
      sessions: new Map(),
      opening: new Map(),
    };
    setInterval(reap, REAP_MS).unref();
  }
  return globalForBrowser.browserState;
}

/** Whether this process can reach a browser. Only the worker does. */
export function hasBrowser(): boolean {
  return !!env.BROWSER_WS_URL;
}

/**
 * What works at the same time gets a browser of its own: the conversation, a
 * scheduled run and each task of a crew member.
 */
export function getSessionKey(instanceId: string, scope: string): string {
  return `browser:${instanceId}:${scope}`;
}

const CHAT = "chat";

/**
 * The conversation goes on with what a scheduled run or a crew member asked for,
 * so it gets their page. False if it has one of its own that would be lost.
 */
export function continueInChat(key: string): boolean {
  const { sessions } = getState();
  const chatKey = key.slice(0, key.lastIndexOf(":") + 1) + CHAT;
  const session = sessions.get(key);
  const current = sessions.get(chatKey);
  if (session && !current) sessions.set(chatKey, session);
  return sessions.get(chatKey) === session;
}

function drop(session: BrowserSession): void {
  const { sessions } = getState();
  // It can have two, see `continueInChat`.
  for (const [name, other] of sessions) {
    if (other === session) sessions.delete(name);
  }
  session.context.close().catch(() => undefined);
}

function reap(): void {
  const cutoff = Date.now() - IDLE_LIMIT_MS;
  for (const session of getState().sessions.values()) {
    if (session.waiting === 0 && session.usedAt < cutoff) drop(session);
  }
}

function getBrowser(): Promise<Browser> {
  const state = getState();
  if (state.browser) return state.browser;
  if (!env.BROWSER_WS_URL) throw new BrowserError("There is no browser here.");
  const connecting = chromium
    .connect(env.BROWSER_WS_URL, { timeout: CONNECT_LIMIT_MS })
    .then((browser) => {
      browser.on("disconnected", () => {
        if (state.browser === connecting) state.browser = null;
        state.sessions.clear();
      });
      return browser;
    });
  state.browser = connecting;
  connecting.catch(() => {
    if (state.browser === connecting) state.browser = null;
  });
  return connecting;
}

function makeRoom(): void {
  const { sessions, opening } = getState();
  if (sessions.size + opening.size < MAX_SESSIONS) return;
  const [oldest] = [...sessions.values()]
    .filter(({ waiting }) => waiting === 0)
    .sort((a, b) => a.usedAt - b.usedAt);
  if (!oldest) {
    throw new BrowserError("The browser is busy. Try again in a few minutes.");
  }
  drop(oldest);
}

/** Makes a tab the one that is used from now on. */
export function showPage(session: BrowserSession, page: Page): void {
  if (session.page === page) return;
  session.page = page;
  session.view = crypto.randomUUID();
}

function watchPage(session: BrowserSession, page: Page): void {
  page.on("framenavigated", (frame) => {
    if (page === session.page && frame === page.mainFrame()) {
      session.view = crypto.randomUUID();
    }
  });
  page.on("domcontentloaded", () => session.privatePages.delete(page));
  // A crashed page answers nothing any more. Closed, it is replaced.
  page.on("crash", () => void page.close().catch(() => undefined));
}

async function createSession(key: string): Promise<BrowserSession> {
  const browser = await getBrowser();
  // Of its own: no cookies or logins are shared, or kept.
  const context = await browser.newContext({
    acceptDownloads: false,
    serviceWorkers: "block",
    viewport: { width: 1280, height: 900 },
  });
  context.setDefaultTimeout(ACTION_LIMIT_MS);
  const page = await context.newPage();
  const session: BrowserSession = {
    context,
    page,
    view: crypto.randomUUID(),
    links: new Set(),
    secrets: new Map(),
    privatePages: new WeakSet(),
    usedAt: Date.now(),
    queue: Promise.resolve(),
    waiting: 0,
  };
  watchPage(session, page);
  context.on("page", (opened) => watchPage(session, opened));
  getState().sessions.set(key, session);
  return session;
}

async function getOrCreate(key: string): Promise<BrowserSession> {
  const { sessions, opening } = getState();
  const existing = sessions.get(key);
  if (existing) return existing;
  const started = opening.get(key);
  if (started) return started;
  makeRoom();
  const creating = createSession(key).finally(() => opening.delete(key));
  opening.set(key, creating);
  return creating;
}

/** A sign-in window closes itself, and leaves the page that opened it. */
async function requirePage(
  session: BrowserSession,
  canCreate: boolean,
): Promise<void> {
  if (!session.page.isClosed()) return;
  const left = session.context.pages().at(-1);
  if (left) showPage(session, left);
  else if (canCreate) showPage(session, await session.context.newPage());
  else throw new BrowserError("That page is closed. Open it again.");
}

/**
 * Lets `work` use a session's page once whatever was asked before is done. Unless
 * `canCreate`, it throws if there is none.
 */
export async function withSession<T>(
  key: string,
  { canCreate }: { canCreate: boolean },
  work: (session: BrowserSession) => Promise<T>,
): Promise<T> {
  const session = canCreate
    ? await getOrCreate(key)
    : getState().sessions.get(key);
  if (!session) {
    throw new BrowserError(
      "No page is open. It closes after 20 minutes without use, so open it again.",
    );
  }
  const attempt = async () => {
    await requirePage(session, canCreate);
    return work(session);
  };
  session.waiting++;
  const result = session.queue.then(async () => {
    try {
      return await withTimeout(attempt(), WORK_LIMIT_MS, "The page hangs");
    } catch (error) {
      // Its page may hang for good, so the next call starts with a new one.
      const isHanging =
        error instanceof Error && error.message === "The page hangs";
      if (isHanging) drop(session);
      // Its message can quote the page.
      throw error instanceof BrowserError
        ? new BrowserError(hideOnPage(session, error.message))
        : error;
    }
  });
  session.queue = result.catch(() => undefined);
  try {
    return await result;
  } finally {
    session.waiting--;
    session.usedAt = Date.now();
  }
}

/** Whether a link to this address was on one of the pages they had open. */
export function wasLinked(key: string, url: string): boolean {
  return getState().sessions.get(key)?.links.has(url) ?? false;
}
