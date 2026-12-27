import { act, type Output } from "./act-on-page";
import { BrowserError } from "./browser-error";
import type {
  HistoryInput,
  HoverInput,
  ScreenshotInput,
  ScrollInput,
  TabsInput,
} from "./browser-call.schema";
import { describeElement } from "./describe-element";
import { movePointer, pointAt, sayDoing } from "./doing";
import { hideOnPage } from "./hide-on-page";
import { readPage } from "./read-page";
import { seePage } from "./see-page";
import { showPage, VIEWPORT, withSession } from "./session-store";

/** What changes nothing on a page but how it is shown. */

const DEFAULT_SCREENS = 0.8;
const MOVE_LIMIT_MS = 20_000;
const SETTLE_MS = 300;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function lookAtScreen(
  key: string,
  { isWhole }: Pick<ScreenshotInput, "isWhole">,
): Promise<Output> {
  return withSession(key, { canCreate: false }, (session) => {
    sayDoing(session, "Looking at the page");
    return seePage(session, isWhole);
  });
}

export function scroll(
  key: string,
  { direction, screens = DEFAULT_SCREENS, x, y }: ScrollInput,
): Promise<Output> {
  return withSession(key, { canCreate: false }, async (session) => {
    const { mouse } = session.page;
    sayDoing(session, "Scrolling");
    await mouse.move(x ?? VIEWPORT.width / 2, y ?? VIEWPORT.height / 2);
    const isAcross = direction === "left" || direction === "right";
    const isBack = direction === "left" || direction === "up";
    const far = screens * (isAcross ? VIEWPORT.width : VIEWPORT.height);
    const by = Math.round(isBack ? -far : far);
    await mouse.wheel(isAcross ? by : 0, isAcross ? 0 : by);
    await pause(SETTLE_MS);
    return seePage(session);
  });
}

export function hover(key: string, { ref, x, y }: HoverInput): Promise<Output> {
  return withSession(key, { canCreate: false }, async (session) => {
    if (ref) {
      await pointAt(
        session,
        (await describeElement(session, ref)).handle,
        false,
      );
      await session.page.getByRef(ref).hover();
    } else if (x !== undefined && y !== undefined) {
      await movePointer(session, { x, y, isPress: false });
      await session.page.mouse.move(x, y);
    } else throw new BrowserError("Give a `ref`, or `x` and `y`.");
    await pause(SETTLE_MS);
    return seePage(session);
  });
}

export function goThroughHistory(
  key: string,
  { to }: HistoryInput,
): Promise<Output> {
  return withSession(key, { canCreate: false }, (session) => {
    sayDoing(session, to === "back" ? "Going back" : "Going forward");
    return act(session, async (page) => {
      const options = {
        waitUntil: "domcontentloaded",
        timeout: MOVE_LIMIT_MS,
      } as const;
      const before = session.view;
      await (to === "back" ? page.goBack(options) : page.goForward(options));
      // A tab begins with an empty page.
      const isBeforeFirst = to === "back" && page.url() === "about:blank";
      if (isBeforeFirst) await page.goForward(options);
      if (isBeforeFirst || session.view === before) {
        throw new BrowserError(`There is no page to go ${to} to.`);
      }
    });
  });
}

export function switchTabs(
  key: string,
  { show, close }: TabsInput,
): Promise<Output> {
  return withSession(key, { canCreate: false }, async (session) => {
    const { context } = session;
    const getTab = (number: number) => {
      const tab = context.pages()[number - 1];
      if (!tab) throw new BrowserError(`There is no tab ${number}.`);
      return tab;
    };
    const target = show === undefined ? null : getTab(show);
    if (close !== undefined) {
      const tab = getTab(close);
      if (context.pages().length === 1) {
        throw new BrowserError("The last tab stays open.");
      }
      await tab.close();
    }
    const next = [target, session.page, context.pages().at(-1)].find(
      (page) => page && !page.isClosed(),
    );
    if (next) showPage(session, next);
    const tabs = await Promise.all(
      context.pages().map(async (page, index) => ({
        tab: index + 1,
        url: hideOnPage(session, page.url()),
        title: hideOnPage(session, await page.title().catch(() => "")),
        ...(page === session.page && { isShown: true }),
      })),
    );
    return target
      ? { ...(await readPage(session)), tabs }
      : { successful: true, tabs };
  });
}
