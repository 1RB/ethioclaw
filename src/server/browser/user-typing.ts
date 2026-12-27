import type { Frame, Page } from "playwright-core";
import { withTimeout } from "~/server/with-timeout";
import { getSiteOfUrl } from "./get-site";
import type { BrowserSession } from "./session-store";

const LIMIT_MS = 2_000;

/** What the user types while they have the browser. It never leaves this process. */
export interface UserTyping {
  page: Page;
  /** The keys, for a field that empties or sends itself. */
  text: string;
  /** What the field holds now. */
  value: string;
  sites: Set<string>;
}

interface Focused {
  value: string | null;
  isPassword: boolean;
}

/** Runs in the page. Null for something that isn't a field, such as a drawing. */
function readFocused(): Focused | "frame" {
  let element = document.activeElement;
  while (element?.shadowRoot?.activeElement) {
    element = element.shadowRoot.activeElement;
  }
  if (element?.tagName === "IFRAME") return "frame";
  const field = element as HTMLInputElement | null;
  const isField = /^(INPUT|TEXTAREA)$/.test(field?.tagName ?? "");
  return {
    value: isField
      ? (field?.value ?? "")
      : field?.isContentEditable
        ? field.innerText
        : null,
    isPassword: isField && field?.type === "password",
  };
}

/** The frame that has the focus, and what its field holds. */
async function findFocused(
  frame: Frame,
): Promise<{ frame: Frame; focused: Focused } | null> {
  const focused = await frame.evaluate(readFocused);
  if (focused !== "frame") return { frame, focused };
  for (const child of frame.childFrames()) {
    const isIn = await child
      .evaluate(() => document.hasFocus())
      .catch(() => false);
    if (isIn) return findFocused(child);
  }
  return null;
}

/** Remembers what they typed, to hide it from the assistant later on. */
export async function noteTyping(
  session: BrowserSession,
  typed: string,
): Promise<void> {
  const { page, privatePages, drawnPages, passwordSites } = session;
  if (session.typing && session.typing.page !== page) endTyping(session);
  const typing = (session.typing ??= {
    page,
    text: "",
    value: "",
    sites: new Set(),
  });
  typing.text += typed;
  const { origin } = new URL(page.url());
  typing.sites.add(origin);
  privatePages.add(page);
  const found = await withTimeout(
    findFocused(page.mainFrame()),
    LIMIT_MS,
    "The page doesn't answer",
  ).catch(() => null);
  if (!found) return;
  const { frame, focused } = found;
  if (URL.canParse(frame.url())) typing.sites.add(new URL(frame.url()).origin);
  if (focused.value === null) drawnPages.add(page);
  else typing.value = focused.value;
  const site = getSiteOfUrl(page.url());
  if (focused.isPassword && site) passwordSites.add(site);
}

export function eraseLast({ typing }: BrowserSession): void {
  if (typing) typing.text = [...typing.text].slice(0, -1).join("");
}

/** They are done with that field. */
export function endTyping(session: BrowserSession): void {
  const { typing, secrets } = session;
  session.typing = null;
  if (!typing) return;
  for (const value of new Set([typing.text.trim(), typing.value.trim()])) {
    if (!value) continue;
    secrets.set(
      value,
      new Set([...(secrets.get(value) ?? []), ...typing.sites]),
    );
  }
}
