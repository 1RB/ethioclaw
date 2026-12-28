import type { Locator, Page } from "playwright-core";
import { getImageSize } from "~/server/files/image-size";
import { withTimeout } from "~/server/with-timeout";
import { BrowserError } from "./browser-error";
import { hideOnPage } from "./hide-on-page";
import { VIEWPORT, type BrowserSession } from "./session-store";

const LIMIT_MS = 15_000;
const QUALITY = 65;
/** Claude takes 8000 pixels at a side, and a phone has to load it. */
const MAX_HEIGHT = 6_000;
const COVER = "#8b8b8b";

const FIELDS =
  "input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=reset]):not([type=file]):not([type=range]), textarea, select, [contenteditable]";

export interface Picture {
  bytes: Buffer;
  width: number;
  height: number;
}

interface PictureOptions {
  /** All of it, from top to bottom, instead of what is on the screen. */
  isWhole?: boolean;
  /** Only this part of the screen. */
  clip?: { x: number; y: number; width: number; height: number };
  quality?: number;
}

/** The elements that show something private, by the outline of the page. */
async function findShown(session: BrowserSession): Promise<Locator[]> {
  const { page } = session;
  const lines = (
    await page.ariaSnapshot({ mode: "ai", timeout: LIMIT_MS })
  ).split("\n");
  const hidden = hideOnPage(session, lines.join("\n")).split("\n");
  if (hidden.length !== lines.length) return [page.locator("body")];
  const refs = new Set<string>();
  for (const [index, line] of lines.entries()) {
    if (line === hidden[index]) continue;
    // A text belongs to the next thing further out that has a ref.
    let indent = Infinity;
    let ref: string | undefined;
    for (let at = index; at >= 0 && !ref; at--) {
      const own = lines[at] ?? "";
      const start = own.search(/\S/);
      if (start < 0 || start >= indent) continue;
      indent = start;
      ref = /\[ref=(\w+)\]/.exec(own)?.[1];
    }
    if (!ref) return [page.locator("body")];
    refs.add(ref);
  }
  return [...refs].map((ref) => page.getByRef(ref));
}

/** What has to be covered, so that no picture gives away what was typed privately. */
async function findPrivate(session: BrowserSession): Promise<Locator[]> {
  const { page, secrets, privatePages, drawnPages, typing } = session;
  if (typing?.page === page) {
    throw new BrowserError("The user is typing there right now.");
  }
  const everywhere = (selector: string) =>
    page.frames().map((frame) => frame.locator(selector));
  return [
    ...(privatePages.has(page) ? everywhere(FIELDS) : []),
    ...(drawnPages.has(page) ? everywhere("canvas") : []),
    ...(secrets.size > 0 ? await findShown(session) : []),
  ];
}

async function getWhole(page: Page) {
  const height = await page.evaluate(() =>
    Math.max(
      document.documentElement.scrollHeight,
      document.body?.scrollHeight ?? 0,
    ),
  );
  return {
    fullPage: true,
    clip: {
      x: 0,
      y: 0,
      width: VIEWPORT.width,
      height: Math.min(MAX_HEIGHT, Math.max(height, VIEWPORT.height)),
    },
  };
}

/** A JPEG of the open page. What was typed privately is covered in it. */
export async function takePicture(
  session: BrowserSession,
  { isWhole = false, clip, quality = QUALITY }: PictureOptions = {},
): Promise<Picture> {
  const { page } = session;
  const take = async () =>
    page.screenshot({
      type: "jpeg",
      quality,
      scale: "css",
      timeout: LIMIT_MS,
      caret: "initial",
      mask: await findPrivate(session),
      maskColor: COVER,
      ...(isWhole ? await getWhole(page) : clip && { clip }),
    });
  try {
    const bytes = await withTimeout(take(), LIMIT_MS * 2, "The page hangs");
    const size = getImageSize(bytes, "image/jpeg") ?? VIEWPORT;
    return { bytes, width: size.width, height: size.height };
  } catch (error) {
    if (error instanceof BrowserError) throw error;
    throw new BrowserError("No picture of the page could be taken.");
  }
}
