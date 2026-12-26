import { BrowserError } from "./browser-error";
import type { ElementDescription } from "./describe-element";

const CARD_NUMBER = /^\d{13,19}$/;

export const YES = /^(true|yes|on|checked)$/i;
const NO = /^(false|no|off|unchecked)$/i;

function isCardNumber(value: string): boolean {
  const digits = value.replace(/[\s-]/g, "");
  if (!CARD_NUMBER.test(digits)) return false;
  const sum = [...digits].reverse().reduce((total, digit, index) => {
    const doubled = Number(digit) * (index % 2 === 1 ? 2 : 1);
    return total + (doubled > 9 ? doubled - 9 : doubled);
  }, 0);
  return sum % 10 === 0;
}

/** Throws if a field can't take this value, before anything is filled in. */
export function checkValue(
  { text, tag, type, options, isSecret }: ElementDescription,
  value: string,
): void {
  if (isSecret || type === "file" || isCardNumber(value)) {
    throw new BrowserError(
      `${text} is for a password, card, code or file, which you can't fill in. Give the user the link to do that step themselves.`,
    );
  }
  if (tag === "select" && !options.includes(value)) {
    throw new BrowserError(
      `${text} has no option "${value}". It has: ${options.slice(0, 40).join(", ")}`,
    );
  }
  if (type === "radio" && !YES.test(value)) {
    throw new BrowserError(
      `Choose ${text} with the value "true", or use the ref of another choice.`,
    );
  }
  if (type === "checkbox" && !YES.test(value) && !NO.test(value)) {
    throw new BrowserError(`${text} takes only "true" or "false".`);
  }
}
