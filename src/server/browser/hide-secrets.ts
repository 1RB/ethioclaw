import { hideSpread } from "./hide-spread";

export const MASK = "•••";
/** Shorter ones, such as a card's code, are only hidden where they stand alone. */
export const MIN_ANYWHERE = 6;
/** Such as a month. Hiding every "12" would only garble the page. */
const MIN_CHARS = 3;
const MIN_GROUPED = 4;

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");
}

function getPattern(secret: string): string {
  const quoted = JSON.stringify(secret).slice(1, -1);
  const forms = new Set([
    secret,
    quoted,
    // As an outline quotes a name.
    secret.replaceAll("'", "''"),
    quoted.replaceAll("'", "''"),
    encodeURIComponent(secret),
    // As a form sends it, which encodes more.
    new URLSearchParams({ q: secret }).toString().slice(2),
  ]);
  const patterns = [...forms].map(escape);
  // Sites write card numbers, IBANs, dates and codes in groups of their own.
  const chars = secret.replace(/[\s./-]/g, "");
  const canBeGrouped = /^\d+$/.test(chars)
    ? chars.length >= MIN_GROUPED
    : /^[\p{L}\d]+$/u.test(chars) && chars.length >= MIN_ANYWHERE;
  if (canBeGrouped) patterns.push([...chars].join("[\\s.\\/-]?"));
  const any = `(?:${patterns.join("|")})`;
  return secret.length < MIN_ANYWHERE ? `(?<!\\w)${any}(?!\\w)` : any;
}

/** Takes out what the user typed privately, since pages can show it again. */
export function hideSecrets(secrets: Iterable<string>, text: string): string {
  // The longest first, or a part of it would be left.
  const known = [...secrets]
    .filter(({ length }) => length >= MIN_CHARS)
    .sort((a, b) => b.length - a.length);
  if (known.length === 0) return text;
  const pattern = new RegExp(known.map(getPattern).join("|"), "gi");
  return hideSpread(known, text.replace(pattern, MASK), MASK);
}
