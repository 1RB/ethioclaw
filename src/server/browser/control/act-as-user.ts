import type { Page } from "playwright-core";
import { load } from "../go-to";
import { requirePage, showPage, type BrowserSession } from "../session-store";
import { endTyping, eraseLast, noteTyping } from "../user-typing";
import type { UserStep } from "./control.schema";
import { openPicker, pick } from "./open-picker";
import { toAddress } from "./to-address";

const MOVE_LIMIT_MS = 20_000;
const DRAG_STEPS = 25;
/** Typed key by key, since codes jump from box to box on those. */
const MAX_KEYS = 200;
/** For a press to open a tab, if it does. */
const NEW_TAB_MS = 400;
const MOVED = {
  waitUntil: "commit",
  timeout: MOVE_LIMIT_MS,
} as const;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function pressKey(
  session: BrowserSession,
  { keyboard }: Page,
  key: string,
): Promise<void> {
  // The value is read before a key that can send it or leave the field.
  const isText = [...key].length === 1;
  if (isText) {
    await keyboard.press(key);
    await noteTyping(session, key);
  } else if (key === "Backspace" || key === "Delete") {
    await keyboard.press(key);
    if (key === "Backspace") eraseLast(session);
    if (session.typing) await noteTyping(session, "");
  } else {
    if (session.typing) await noteTyping(session, "");
    endTyping(session);
    await keyboard.press(key);
  }
}

async function takeStep(session: BrowserSession, step: UserStep) {
  const { page } = session;
  const { mouse, keyboard } = page;
  if (step.type !== "type" && step.type !== "key" && step.type !== "scroll") {
    endTyping(session);
  }
  if (step.type === "pick") return pick(session, step.value);
  session.picker = null;
  switch (step.type) {
    case "click":
      if (step.button === "left" && (await openPicker(session, step))) return;
      return mouse.click(step.x, step.y, {
        clickCount: step.count,
        button: step.button,
      });
    case "drag":
      await mouse.move(step.x, step.y);
      await mouse.down();
      try {
        await mouse.move(step.toX, step.toY, { steps: DRAG_STEPS });
      } finally {
        await mouse.up();
      }
      return;
    case "type":
      // Hidden from now on, also if the page sends it at the last key.
      await noteTyping(session, step.text);
      if (step.text.length <= MAX_KEYS) await keyboard.type(step.text);
      else await keyboard.insertText(step.text);
      return noteTyping(session, "");
    case "key":
      return pressKey(session, page, step.key);
    case "scroll":
      await mouse.move(step.x, step.y);
      return mouse.wheel(step.dx, step.dy);
    case "back":
      await page.goBack(MOVED);
      return;
    case "forward":
      await page.goForward(MOVED);
      return;
    case "reload":
      await page.reload(MOVED);
      return;
    case "go":
      return load(session, page, toAddress(step.address));
  }
}

/** Does what the user does on the page, in that order, and follows a new tab. */
export async function actAsUser(
  session: BrowserSession,
  steps: UserStep[],
): Promise<void> {
  for (const step of steps) {
    await requirePage(session, true);
    const { context } = session;
    const before = new Set(context.pages());
    await takeStep(session, step);
    if (step.type !== "click" && step.type !== "key") continue;
    const opened = () => context.pages().find((page) => !before.has(page));
    if (!opened()) await pause(NEW_TAB_MS / steps.length);
    const tab = opened();
    if (tab) showPage(session, tab);
  }
}
