import { sanitizeString } from "../trustclaw/agent/context/build-context";

const BEFORE = 40;
const LENGTH = 140;

/** One line of a message around the words that were searched for. */
export function getSnippet(text: string, query: string): string {
  const line = text.replace(/\s+/g, " ").trim();
  const at = line
    .toLowerCase()
    .indexOf(query.replace(/\s+/g, " ").trim().toLowerCase());
  if (line.length <= LENGTH) return line;

  let start = Math.max(0, at - BEFORE);
  const space = line.indexOf(" ", start);
  if (start > 0 && space !== -1 && space < at) start = space + 1;
  const end = start + LENGTH;
  // Cutting by index can split an emoji in half.
  const cut = sanitizeString(line.slice(start, end)).replace(/\uFFFD/g, "");
  return `${start > 0 ? "…" : ""}${cut.trimEnd()}${end < line.length ? "…" : ""}`;
}
