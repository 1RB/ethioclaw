import type { ReadingTime } from "./reading-time";
import { readXml } from "./read-xml";
import { TextBuilder } from "./text-builder";

const BLOCKS =
  /^(address|article|aside|blockquote|br|dd|div|dl|dt|figcaption|figure|footer|form|h[1-6]|header|hr|li|main|nav|ol|p|pre|section|table|tr|ul)$/;
/** They say nothing to a reader. */
const HIDDEN = new Set([
  "script",
  "style",
  "template",
  "noscript",
  "svg",
  "head",
]);

/** What a page says, without its markup. */
export function htmlToText(html: string, time: ReadingTime): string {
  const text = new TextBuilder();
  for (const piece of readXml(html, time, HIDDEN)) {
    if (text.isFull) break;
    if (piece.type === "text") {
      text.add(piece.text.replace(/\s+/g, " "));
      continue;
    }
    const name = piece.name.toLowerCase();
    if (piece.type === "open" && /^h[1-6]$/.test(name)) {
      text.add(`\n\n${"#".repeat(Number(name[1]))} `);
    } else if (piece.type === "open" && name === "li") text.add("\n- ");
    else if (name === "td" || name === "th") {
      if (piece.type === "close") text.add(" | ");
    } else if (BLOCKS.test(name)) text.add("\n");
  }
  return text.toString();
}
