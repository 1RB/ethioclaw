export interface TextRun {
  text: string;
  isBold?: boolean;
  isItalic?: boolean;
  isStruck?: boolean;
  isCode?: boolean;
  link?: string;
}

type Style = Omit<TextRun, "text">;

/** What can start in the middle of a text. The first match wins. */
const MARK =
  /\\([\\`*_{}[\]()#+\-.!|~>])|`([^`]+)`|\*\*(?=\S)([^]{1,2000}?\S)\*\*|__(?=\S)([^]{1,2000}?\S)__(?!\w)|~~(?=\S)([^]{1,2000}?\S)~~|\*(?=\S)([^*]{0,2000}[^*\s])\*|(?<!\w)_(?=\S)([^_]{0,2000}[^_\s])_(?!\w)|\[([^\]\n]{1,500})\]\((https?:\/\/[^\s)]{1,2000}|mailto:[^\s)]{1,300})\)/;

const MAX_DEPTH = 4;

/** Splits a line of markdown where its style changes. */
export function parseInline(
  source: string,
  style: Style = {},
  depth = 0,
): TextRun[] {
  const runs: TextRun[] = [];
  let rest = source;
  while (rest) {
    const match = depth < MAX_DEPTH ? MARK.exec(rest) : null;
    if (!match) {
      runs.push({ ...style, text: rest });
      break;
    }
    if (match.index > 0) {
      runs.push({ ...style, text: rest.slice(0, match.index) });
    }
    const [whole, escaped, code, bold, bold2, struck, italic, italic2] = match;
    const [label, link] = match.slice(8);
    const nest = (text: string, added: Style) =>
      parseInline(text, { ...style, ...added }, depth + 1);
    if (escaped) runs.push({ ...style, text: escaped });
    else if (code) runs.push({ ...style, text: code, isCode: true });
    else if (bold ?? bold2) {
      runs.push(...nest(bold ?? bold2 ?? "", { isBold: true }));
    } else if (struck) runs.push(...nest(struck, { isStruck: true }));
    else if (italic ?? italic2) {
      runs.push(...nest(italic ?? italic2 ?? "", { isItalic: true }));
    } else if (label && link) runs.push(...nest(label, { link }));
    rest = rest.slice(match.index + whole.length);
  }
  return runs;
}
