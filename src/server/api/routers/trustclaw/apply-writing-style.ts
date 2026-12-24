import type { WritingStyle } from "./updateIdentity.schema";

/** An older assistant has a style in its other prompts, too. This one counts. */
const OPENING = "This replaces any earlier writing style.";

const INSTRUCTIONS: Record<WritingStyle, string> = {
  professional:
    "Write in a professional, business-appropriate tone. Use proper grammar and formatting. Be direct and clear.",
  friendly:
    "Write in a warm, friendly, conversational tone. Be approachable and casual while still being helpful.",
  playful:
    "Write in a playful, witty style. Use humor and clever phrasing. Be entertaining while still being helpful.",
  lowercase:
    "Always write in all lowercase letters. Never capitalize anything, not even the first letter of sentences or proper nouns. Keep it casual and relaxed.",
};

/**
 * The user prompt with a paragraph for the style in place of an earlier one.
 * Null takes it out again. The rest of the prompt stays.
 */
export function applyWritingStyle(
  userPrompt: string | null,
  style: WritingStyle | null,
): string | null {
  const others = (userPrompt ?? "")
    .split("\n\n")
    .filter((paragraph) => paragraph && !paragraph.startsWith(OPENING));
  const paragraphs = style
    ? [...others, `${OPENING} ${INSTRUCTIONS[style]}`]
    : others;
  return paragraphs.length > 0 ? paragraphs.join("\n\n") : null;
}
