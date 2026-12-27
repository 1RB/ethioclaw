import type { Frame, Page } from "playwright-core";
import { BrowserError } from "./browser-error";

/**
 * Checks that only a person may do. Never let the assistant press or fill one, or
 * help it around one.
 */
const PERSON_CHECK =
  /^https:\/\/([\w-]+\.)*(challenges\.cloudflare\.com|hcaptcha\.com|recaptcha\.net|arkoselabs\.com|funcaptcha\.com|geetest\.com|captcha-delivery\.com|perimeterx\.net|px-cloud\.net|friendlycaptcha\.(com|eu)|mtcaptcha\.com)\/|^https:\/\/www\.google\.com\/recaptcha\//;
const FOR_THE_USER =
  "That is a check that a person is there, which only the user may do. Call browser_hand_over.";

const isPersonCheck = (frame: Frame) => PERSON_CHECK.test(frame.url());

/** Throws if one of these frames is such a check. */
export function refusePersonCheck(frames: Array<Frame | null>): void {
  if (frames.some((frame) => frame && isPersonCheck(frame))) {
    throw new BrowserError(FOR_THE_USER);
  }
}

/**
 * Throws if a frame that `isMeant` tells is such a check. Some stand where the
 * page's own scripts can't find them.
 */
export async function refuseHiddenCheck(
  page: Page,
  isMeant: (frame: Frame) => Promise<boolean>,
): Promise<void> {
  for (const frame of page.frames().filter(isPersonCheck)) {
    if (await isMeant(frame).catch(() => false)) refusePersonCheck([frame]);
  }
}
