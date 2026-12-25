import { describeAction } from "./describe-action";

const MAX_CHARS = 120;

function shorten(text: string): string {
  // Counted in whole characters, so an emoji is never cut in half.
  const chars = Array.from(text);
  if (chars.length <= MAX_CHARS) return text;
  const cut = chars.slice(0, MAX_CHARS - 1).join("");
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > MAX_CHARS / 2 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/**
 * The title of an approval: the model's own sentence, or the action in words if
 * it gave none. The app is shown beside it, so it isn't part of the title.
 */
export function buildTitle(
  slugs: string[],
  input: Record<string, unknown>,
): string {
  const thought = typeof input.thought === "string" ? input.thought : "";
  const line = thought
    .split(/\r?\n/)
    .map((text) => text.trim())
    .find(Boolean);
  return line ? shorten(line) : describeAction(slugs);
}
