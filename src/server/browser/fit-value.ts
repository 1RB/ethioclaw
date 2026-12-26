import { BrowserError } from "./browser-error";
import type { ElementDescription } from "./describe-element";

/** Of a card number that is spread over four boxes. */
const MAX_BOX_CHARS = 4;

/** Whether what is typed goes on in the boxes after this one. */
export function isFirstBox(maxLength: number, value: string): boolean {
  return maxLength > 0 && maxLength < value.length;
}

/** Writes a number, a date or a code the way the field has room for. */
export function fitValue(
  { text, tag, maxLength }: ElementDescription,
  value: string,
): string {
  const fits = (attempt: string) =>
    tag === "select" || !isFirstBox(maxLength, attempt);
  if (fits(value)) return value;
  const isNumber = /^[\d\s./-]+$/.test(value);
  const compact = value.replace(/\s/g, "");
  // "12/2028" where there is room for "12/28".
  const short = compact.replace(/^(\d{1,2}[./-])20(\d\d)$/, "$1$2");
  const digits = short.replace(/\D/g, "");
  const fitting = isNumber && [compact, short, digits].find(fits);
  if (fitting) return fitting;
  const isCode = /^[a-z\d]+$/i.test(isNumber ? digits : value);
  // A date that is too long is a mistake, not a code for several boxes.
  if (maxLength > MAX_BOX_CHARS || !isCode || short.includes("/")) {
    throw new BrowserError(
      `That is too long for ${text}, which takes ${maxLength} characters. Nothing was filled in.`,
    );
  }
  return isNumber ? digits : value;
}
