import {
  chromium,
  type Browser,
  type BrowserContext,
  type Page,
} from "playwright-core";
import moment from "moment";
import { env } from "~/env";
import { withTimeout } from "~/server/with-timeout";
import { BrowserError } from "./browser-error";
import { getSiteOfUrl } from "./get-site";
import { hideOnPage } from "./hide-on-page";
import type { OpenPicker } from "./control/open-picker";
import type { SharedScreen } from "./live/shared-screen";
import { answerDialog, type PageDialog } from "./answer-dialog";
import { catchDownload, type CaughtDownload } from "./catch-download";
import { limitDownloads } from "./limit-downloads";
import { keepState, keepStateSoon } from "./signed-in/keep-state";
import { getRevision } from "./signed-in/merge-state";
import type { StorageState } from "./signed-in/browser-state.schema";
import { loadState } from "./signed-in/stored-state";
import { endTyping, type UserTyping } from "./user-typing";

const CONNECT_LIMIT_MS = 10_000;
const ACTION_LIMIT_MS = 15_000;
/** A page can hang in ways that Playwright waits for without an end. */
const WORK_LIMIT_MS = 100_000;
/** Long enough to decide a card about the page that is open. */
const IDLE_LIMIT_MS = 20 * 60_000;
/** For the user to come and do what the assistant asked them to do there. */
const ASKED_LIMIT_MS = 60 * 60_000;
const REAP_MS = 60_000;
const MAX_SESSIONS = 8;
const MAX_HELD = 3;
const CLOSING_LIMIT_MS = 5_000;
/** What the assistant may do again if the user went away without handing it back. */
const CONTROL_MINUTES = 15;
export const VIEWPORT = { width: 1280, height: 900 };
const USER_HAS_IT =
  "The user has the browser right now, so nothing was done there. Don't wait for them: do what doesn't need it, or end your reply. They say when they are done.";

const USER_TOOK_IT =
  "The user took over the browser in the middle of this, so it may be done, half done or not done. Don't wait for them: do what doesn't need it, or end your reply. They say when they are done.";

export interface Pointer {
  x: number;
  y: number;
  isPress: boolean;
}

export interface BrowserSession {
  instanceId: string;
  isClosed: boolean;
  context: BrowserContext;
  page: Page;
  /** Names the document that is shown. Another one, or a reload, has another. */
  view: string;
  /** The same for every tab. */
  views: WeakMap<Page, string>;
  /** Documents that a request on a card is about, so their tabs stay open. */
  heldViews: Set<string>;
  /** Addresses of links that were on a page, which are safe to open. */
  links: Set<string>;
  /** What the user typed privately, and the sites that got it. */
  secrets: Map<string, Set<string>>;
  /** Tabs whose fields still hold some of it. */
  privatePages: WeakSet<Page>;
  /** Tabs where the user typed into something drawn, which can't be read. */
  drawnPages: WeakSet<Page>;
  /**
   * Sites on which the user approved something, and until when that covers more
   * of the same. See `site-permission.ts`.
   */
  allowedSites: Map<string, number>;
  /** Sites where it signs the user up, and since when. See `sign-up.ts`. */
  signUps: Map<string, number>;
  /** What keeps it signed in, see `signed-in/`. */
  storage: {
    base: StorageState;
    revision: number;
    visited: Set<string>;
    signedIn: Set<string>;
    timer: ReturnType<typeof setTimeout> | undefined;
    saving: Promise<void>;
  };
  /** Until when the user has it to themselves, or 0. */
  controlUntil: number;
  /** While the assistant's last touch ends, after they took over. */
  finishing: Promise<void> | null;
  /** What the assistant asked the user to do there. */
  asked: string | null;
  /** What the user is typing there, only to hide it afterwards. */
  typing: UserTyping | null;
  /** A menu or calendar that they opened, which the browser draws outside of the page. */
  picker: OpenPicker | null;
  /** Sites where they typed a password themselves. */
  passwordSites: Set<string>;
  /** What the assistant did last or is doing, for the user who watches. */
  doing: string | null;
  pointer: Pointer | null;
  screen: SharedScreen | null;
  /** What it took pictures of for the model, by id. */
  pictures: Map<string, Buffer>;
  /** What the pages did besides, until the assistant heard of it. */
  downloads: CaughtDownload[];
  /** Of all that it ever began. */
  downloadCount: number;
  dialogs: PageDialog[];
  /** What is being pressed, and the question of the page that may get an OK. */
  press: { element: string; confirms?: string } | null;
  /** The question that got a no last, and what was pressed for it. */
  refused: { element: string; says: string } | null;
  usedAt: number;
  /** The end of whatever was asked last. One thing happens at a time. */
  queue: Promise<unknown>;
  waiting: number;
}

interface BrowserState {
  browser: Promise<Browser> | null;
  /** By instance, what is being stored by sessions that are closing. */
  closing: Map<string, Promise<void>>;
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
      closing: new Map(),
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

export const CHAT = "chat";

/** The assistant that a session belongs to. */
function getInstanceId(key: string): string {
  return key.slice("browser:".length, key.lastIndexOf(":"));
}

/** What works there: "chat", a run or a crew member's task. */
export function getScope(key: string): string {
  return key.slice(key.lastIndexOf(":") + 1);
}

/**
 * The conversation goes on with what a scheduled run or a crew member asked for,
 * so it gets their page. False if it has one of its own that would be lost, unless
 * that is wanted.
 */
export function continueInChat(key: string, replaces = false): boolean {
  const { sessions } = getState();
  const chatKey = getSessionKey(getInstanceId(key), CHAT);
  const session = sessions.get(key);
  const current = sessions.get(chatKey);
  if (session && current && current !== session && replaces) {
    void closeSession(current);
  }
  if (session && (!current || replaces)) sessions.set(chatKey, session);
  return sessions.get(chatKey) === session;
}

/** Closes it once its sign-ins are stored. It is gone for everyone at once. */
async function closeSession(session: BrowserSession): Promise<void> {
  const { sessions, closing } = getState();
  // It can have two, see `continueInChat`.
  for (const [name, other] of sessions) {
    if (other === session) sessions.delete(name);
  }
  if (session.isClosed) return;
  session.isClosed = true;
  const { instanceId, context } = session;
  const saving = Promise.all([
    closing.get(instanceId),
    keepState(session),
  ]).then(() => undefined);
  closing.set(instanceId, saving);
  await saving;
  if (closing.get(instanceId) === saving) closing.delete(instanceId);
  await context.close().catch(() => undefined);
}

/** The sessions of an assistant that are open, by key, the last used first. */
export function listSessions(instanceId: string): [string, BrowserSession][] {
  return [...getState().sessions]
    .filter(([, session]) => session.instanceId === instanceId)
    .sort(([, a], [, b]) => b.usedAt - a.usedAt);
}

export function hasUserControl({ controlUntil }: BrowserSession): boolean {
  return moment().isBefore(controlUntil);
}

/**
 * Asked before every single thing on a page, since a form or a long text goes on
 * for a while. Throws once the user took over.
 */
export function requireOwnControl(session: BrowserSession): void {
  if (hasUserControl(session)) throw new BrowserError(USER_TOOK_IT);
}

/** The user has it from now on, for as long as they do something. */
export function giveControl(session: BrowserSession): void {
  session.controlUntil = moment().add(CONTROL_MINUTES, "minutes").valueOf();
  session.usedAt = Date.now();
}

function reap(): void {
  for (const session of new Set(getState().sessions.values())) {
    const limit = session.asked ? ASKED_LIMIT_MS : IDLE_LIMIT_MS;
    const isIdle = session.usedAt < Date.now() - limit;
    if (session.waiting === 0 && isIdle) void closeSession(session);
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
        for (const session of state.sessions.values()) session.isClosed = true;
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
    .filter((session) => session.waiting === 0 && !hasUserControl(session))
    .sort((a, b) => a.usedAt - b.usedAt);
  if (!oldest) {
    throw new BrowserError("The browser is busy. Try again in a few minutes.");
  }
  void closeSession(oldest);
}

/** Makes a tab the one that is used from now on. */
export function showPage(session: BrowserSession, page: Page): void {
  if (session.page === page) return;
  session.page = page;
  session.view = session.views.get(page) ?? nameView(session, page);
  page.bringToFront().catch(() => undefined);
}

function nameView({ views }: BrowserSession, page: Page): string {
  const view = crypto.randomUUID();
  views.set(page, view);
  return view;
}

function watchPage(session: BrowserSession, page: Page): void {
  nameView(session, page);
  page.on("framenavigated", (frame) => {
    if (frame !== page.mainFrame()) return;
    const view = nameView(session, page);
    if (page === session.page) {
      session.view = view;
      session.picker = null;
    }
    const site = getSiteOfUrl(frame.url());
    if (site) session.storage.visited.add(site);
  });
  page.on("domcontentloaded", () => {
    session.privatePages.delete(page);
    session.drawnPages.delete(page);
  });
  page.on("dialog", (dialog) => void answerDialog(session, dialog));
  page.on("download", (download) => catchDownload(session, download));
  // A crashed page answers nothing any more. Closed, it is replaced.
  page.on("crash", () => void page.close().catch(() => undefined));
}

async function openContext(browser: Browser, state: StorageState) {
  const options = {
    acceptDownloads: true,
    serviceWorkers: "block",
    viewport: VIEWPORT,
  } as const;
  try {
    return await browser.newContext({ ...options, storageState: state });
  } catch (error) {
    if (state.cookies.length + state.origins.length === 0) throw error;
    // Signed out is better than no browser.
    console.error("[browser] the stored sign-ins couldn't be used");
    return browser.newContext(options);
  }
}

async function createSession(key: string): Promise<BrowserSession> {
  const instanceId = getInstanceId(key);
  const browser = await getBrowser();
  // One that is closing may have just signed in somewhere.
  await withTimeout(
    getState().closing.get(instanceId) ?? Promise.resolve(),
    CLOSING_LIMIT_MS,
    "It takes too long",
  ).catch(() => undefined);
  const stored = await loadState(instanceId);
  const base = { cookies: stored.cookies, origins: stored.origins };
  const context = await openContext(browser, base);
  context.setDefaultTimeout(ACTION_LIMIT_MS);
  const page = await context.newPage();
  const downloads: CaughtDownload[] = [];
  await limitDownloads({ browser, context, page, downloads }).catch((error) =>
    console.error("[browser] limiting downloads failed:", error),
  );
  const session: BrowserSession = {
    instanceId,
    isClosed: false,
    context,
    page,
    view: "",
    views: new WeakMap(),
    heldViews: new Set(),
    links: new Set(),
    secrets: new Map(),
    privatePages: new WeakSet(),
    drawnPages: new WeakSet(),
    allowedSites: new Map(),
    signUps: new Map(),
    storage: {
      base,
      revision: getRevision(stored),
      visited: new Set(),
      signedIn: new Set(),
      timer: undefined,
      saving: Promise.resolve(),
    },
    controlUntil: 0,
    finishing: null,
    asked: null,
    typing: null,
    picker: null,
    passwordSites: new Set(),
    doing: null,
    pointer: null,
    screen: null,
    pictures: new Map(),
    downloads,
    downloadCount: 0,
    dialogs: [],
    press: null,
    refused: null,
    usedAt: Date.now(),
    queue: Promise.resolve(),
    waiting: 0,
  };
  watchPage(session, page);
  session.view = session.views.get(page) ?? "";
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
export async function requirePage(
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
 * Lets the assistant use a session's page once whatever it asked before is done.
 * Unless `canCreate`, it throws if there is none, and always while the user has it.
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
    if (hasUserControl(session)) throw new BrowserError(USER_HAS_IT);
    // They went away in the middle of it.
    if (session.typing) endTyping(session);
    await requirePage(session, canCreate);
    const done = await work(session);
    // It could tell what they are typing there by now.
    requireOwnControl(session);
    return done;
  };
  session.waiting++;
  const result = session.queue.then(async () => {
    try {
      return await withTimeout(attempt(), WORK_LIMIT_MS, "The page hangs");
    } catch (error) {
      // Its page may hang for good, so the next call starts with a new one.
      const isHanging =
        error instanceof Error && error.message === "The page hangs";
      if (isHanging) void closeSession(session);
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
    if (!session.isClosed) keepStateSoon(session);
  }
}

/** Keeps the tab of a request that waits on a card. */
export function holdView(key: string, view: string): void {
  const held = findSession(key)?.heldViews;
  if (!held) return;
  held.delete(view);
  held.add(view);
  const [oldest] = held;
  if (held.size > MAX_HELD && oldest) held.delete(oldest);
}

/** Closes the tabs that nothing needs any more. */
export function closeOtherTabs({
  context,
  page,
  views,
  heldViews,
}: BrowserSession): void {
  for (const other of context.pages()) {
    const isHeld = heldViews.has(views.get(other) ?? "");
    if (other !== page && !isHeld) other.close().catch(() => undefined);
  }
}

/** The session that is open by this key, if there is one. */
export function findSession(key: string): BrowserSession | undefined {
  return getState().sessions.get(key);
}

/** Whether a link to this address was on one of the pages they had open. */
export function wasLinked(key: string, url: string): boolean {
  return getState().sessions.get(key)?.links.has(url) ?? false;
}
