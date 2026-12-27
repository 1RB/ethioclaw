import { countPages } from "~/server/files/file-reference";
import type { UserContentPart } from "../types";

/** Models charge images by size, not by the length of their data. */
const TOKENS_PER_IMAGE = 1_500;
/** Each page of a PDF is read as text and looked at. */
const TOKENS_PER_PAGE = 2_500;
const CHARS_PER_TOKEN = 4;

function estimateTokens(part: UserContentPart): number {
  switch (part.type) {
    case "text":
      return part.text.length / CHARS_PER_TOKEN;
    case "image":
      return TOKENS_PER_IMAGE;
    case "file":
      return TOKENS_PER_PAGE * countPages(part.data);
  }
}

/** The size of a user message, with images counted as so many characters. */
export function estimateUserChars(content: string | UserContentPart[]): number {
  if (typeof content === "string") return content.length;
  return content.reduce(
    (chars, part) => chars + estimateTokens(part) * CHARS_PER_TOKEN,
    0,
  );
}
