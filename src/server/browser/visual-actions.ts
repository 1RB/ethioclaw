import type { Page } from "playwright-core";
import {
  act,
  CHANGED,
  getAddress,
  requireSamePage,
  type OnStart,
  type Output,
} from "./act-on-page";
import { BrowserError } from "./browser-error";
import {
  MAX_TYPED_KEYS,
  type ClickAtInput,
  type DescribedClickAt,
  type DescribedDrag,
  type DescribedKey,
  type DescribedType,
  type DragInput,
  type KeyInput,
  type TypeInput,
} from "./browser-call.schema";
import { isCardNumber } from "./check-value";
import type { ElementDescription } from "./describe-element";
import { describeFocus } from "./describe-focus";
import { describePoint, type Point } from "./describe-point";
import { movePointer, sayDoing } from "./doing";
import { hideOnPage } from "./hide-on-page";
import { seePage } from "./see-page";
import {
  requireOwnControl,
  withSession,
  type BrowserSession,
} from "./session-store";

const DRAG_STEPS = 20;
const KEY_MS = 8;

const readScroll = (page: Page): Promise<Point> =>
  page.evaluate(() => ({
    x: Math.round(window.scrollX),
    y: Math.round(window.scrollY),
  }));

/** What the card shows, and what is checked again before it runs. */
async function describePage(session: BrowserSession) {
  return {
    page: getAddress(session),
    view: session.view,
    scroll: await readScroll(session.page),
  };
}

/** Back to how it was when this was asked for. */
async function returnTo(
  session: BrowserSession,
  asked: { page: string; view: string; scroll: Point },
): Promise<void> {
  requireSamePage(session, asked);
  await session.page.evaluate(
    ({ x, y }) => window.scrollTo({ left: x, top: y, behavior: "instant" }),
    asked.scroll,
  );
}

function requireText(
  session: BrowserSession,
  { text }: ElementDescription,
  asked: string,
): void {
  if (text !== hideOnPage(session, asked)) throw new BrowserError(CHANGED);
}

export function describeClickAt(
  key: string,
  input: ClickAtInput,
): Promise<DescribedClickAt> {
  return withSession(key, { canCreate: false }, async (session) => ({
    ...input,
    ...(await describePage(session)),
    element: (await describePoint(session, input)).text,
  }));
}

export function clickAt(
  key: string,
  call: DescribedClickAt,
  onStart: OnStart,
): Promise<Output> {
  return withSession(key, { canCreate: false }, async (session) => {
    await returnTo(session, call);
    requireText(session, await describePoint(session, call), call.element);
    const { x, y, kind } = call;
    sayDoing(session, call.thought);
    await movePointer(session, { x, y, isPress: true });
    onStart();
    return act(
      session,
      (page) =>
        page.mouse.click(x, y, {
          ...(kind === "double" && { clickCount: 2 }),
          ...(kind === "right" && { button: "right" }),
        }),
      seePage,
    );
  });
}

export function describeDrag(
  key: string,
  input: DragInput,
): Promise<DescribedDrag> {
  return withSession(key, { canCreate: false }, async (session) => {
    const { toX, toY } = input;
    return {
      ...input,
      ...(await describePage(session)),
      element: (await describePoint(session, input)).text,
      onto: (await describePoint(session, { x: toX, y: toY })).text,
    };
  });
}

export function drag(
  key: string,
  call: DescribedDrag,
  onStart: OnStart,
): Promise<Output> {
  return withSession(key, { canCreate: false }, async (session) => {
    await returnTo(session, call);
    const { x, y, toX, toY } = call;
    requireText(session, await describePoint(session, call), call.element);
    const target = await describePoint(session, { x: toX, y: toY });
    requireText(session, target, call.onto);
    sayDoing(session, call.thought);
    await movePointer(session, { x, y, isPress: true });
    onStart();
    return act(
      session,
      async ({ mouse }) => {
        await mouse.move(x, y);
        await mouse.down();
        try {
          await mouse.move(toX, toY, { steps: DRAG_STEPS });
        } finally {
          await mouse.up();
        }
        await movePointer(session, { x: toX, y: toY, isPress: false });
      },
      seePage,
    );
  });
}

/** Where a text goes: into what is at the place, or into what has the focus. */
function findTarget(
  session: BrowserSession,
  { x, y }: { x?: number; y?: number },
): Promise<ElementDescription> {
  return x === undefined || y === undefined
    ? describeFocus(session)
    : describePoint(session, { x, y });
}

function requireOpenText(
  { privateKind, text }: ElementDescription,
  value: string,
): void {
  if (privateKind === null && !isCardNumber(value)) return;
  throw new BrowserError(
    `${text} takes something private. Use browser_fill for it, and leave the value out.`,
  );
}

export function describeType(
  key: string,
  input: TypeInput,
): Promise<DescribedType> {
  return withSession(key, { canCreate: false }, async (session) => {
    const target = await findTarget(session, input);
    requireOpenText(target, input.text);
    if (/^(select|button)$/.test(target.tag)) {
      throw new BrowserError(`${target.text} takes no text.`);
    }
    return {
      ...input,
      ...(await describePage(session)),
      element: target.text,
    };
  });
}

export function typeText(
  key: string,
  call: DescribedType,
  onStart: OnStart,
): Promise<Output> {
  return withSession(key, { canCreate: false }, async (session) => {
    await returnTo(session, call);
    const { x, y, text, pressEnter } = call;
    const target = await findTarget(session, call);
    requireText(session, target, call.element);
    requireOpenText(target, text);
    sayDoing(session, call.thought);
    if (x !== undefined && y !== undefined) {
      await movePointer(session, { x, y, isPress: true });
    }
    onStart();
    return act(
      session,
      async ({ mouse, keyboard }) => {
        if (x !== undefined && y !== undefined) await mouse.click(x, y);
        // The page may have moved the focus to something that nobody approved.
        requireOpenText(await describeFocus(session), text);
        requireOwnControl(session);
        if (text.length <= MAX_TYPED_KEYS) {
          // Key by key, since drawn pages often listen to those.
          for (const letter of text) {
            requireOwnControl(session);
            await keyboard.type(letter, { delay: KEY_MS });
          }
        } else await keyboard.insertText(text);
        requireOwnControl(session);
        if (pressEnter) await keyboard.press("Enter");
      },
      seePage,
    );
  });
}

export function describeKey(
  key: string,
  input: KeyInput,
): Promise<DescribedKey> {
  return withSession(key, { canCreate: false }, async (session) => ({
    ...input,
    page: getAddress(session),
    view: session.view,
    element: (await describeFocus(session)).text,
  }));
}

export function pressKey(
  key: string,
  call: DescribedKey,
  onStart: OnStart,
): Promise<Output> {
  return withSession(key, { canCreate: false }, async (session) => {
    requireSamePage(session, call);
    requireText(session, await describeFocus(session), call.element);
    sayDoing(session, call.thought);
    onStart();
    return act(
      session,
      async ({ keyboard }) => {
        for (let count = 0; count < (call.times ?? 1); count++) {
          requireOwnControl(session);
          try {
            await keyboard.press(call.key);
          } catch (error) {
            const isUnknown =
              error instanceof Error && error.message.includes("Unknown key");
            if (!isUnknown) throw error;
            throw new BrowserError(`There is no key "${call.key}".`);
          }
        }
      },
      seePage,
    );
  });
}
