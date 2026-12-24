import type { UserContentPart } from "../types";

/** Models charge images by size, not by the length of their data. */
const TOKENS_PER_IMAGE = 1_500;
const CHARS_PER_TOKEN = 4;

/** The size of a user message, with images counted as so many characters. */
export function estimateUserChars(content: string | UserContentPart[]): number {
  if (typeof content === "string") return content.length;
  return content.reduce(
    (chars, part) =>
      chars +
      (part.type === "text"
        ? part.text.length
        : TOKENS_PER_IMAGE * CHARS_PER_TOKEN),
    0,
  );
}
