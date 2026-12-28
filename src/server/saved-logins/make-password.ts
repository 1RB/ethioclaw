import { randomInt } from "node:crypto";
import type { PrivateField } from "~/server/browser/browser-call.schema";

// Without those that look alike, for someone who has to type it off a screen.
const KINDS = [
  "abcdefghijkmnpqrstuvwxyz",
  "ABCDEFGHJKLMNPQRSTUVWXYZ",
  "23456789",
];
/** The ones that nearly every site takes. */
const SYMBOLS = "!@#$%*-_?";

const pick = (from: string) => from.charAt(randomInt(from.length));

/** A random password with some of each kind, since many sites ask for that. */
export function makePassword({
  length,
  symbols,
}: NonNullable<PrivateField["made"]>): string {
  const kinds = symbols ? [...KINDS, SYMBOLS] : KINDS;
  const all = KINDS.join("");
  const chars = [
    ...kinds.map(pick),
    ...Array.from({ length: Math.max(0, length - kinds.length) }, () =>
      pick(all),
    ),
  ];
  for (let at = chars.length - 1; at > 0; at--) {
    const other = randomInt(at + 1);
    [chars[at], chars[other]] = [chars[other]!, chars[at]!];
  }
  return chars.join("");
}
