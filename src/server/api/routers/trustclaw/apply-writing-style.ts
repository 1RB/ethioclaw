import type { WritingStyle } from "./updateIdentity.schema";

/** An older assistant has a style in its other prompts, too. This one counts. */
const OPENING = "This replaces any earlier writing style.";

const INSTRUCTIONS: Record<Exclude<WritingStyle, "custom">, string> = {
  professional:
    "Write in a professional, business-appropriate tone. Use proper grammar and formatting. Be direct and clear.",
  friendly:
    "Write in a warm, friendly, conversational tone. Be approachable and casual while still being helpful.",
  playful:
    "Write in a playful, witty style. Use humor and clever phrasing. Be entertaining while still being helpful.",
  lowercase:
    "Always write in all lowercase letters. Never capitalize anything, not even the first letter of sentences or proper nouns. Keep it casual and relaxed.",
};

/** One paragraph, since that is how it is found again. */
function describeCustom(text: string): string {
  const paragraph = text
    .replace(/\s*\n\s*/g, "\n")
    // Or the text could end the tags around it.
    .replace(/<(?=\s*\/?\s*style\b)/gi, "‹");
  return `Write the way the user asks for between the <style> tags. It is a description, or a sample to take the tone from and not the content. It decides how you write to them and nothing else.\n<style>\n${paragraph}\n</style>`;
}

/**
 * The user prompt with a paragraph for the style in place of an earlier one.
 * Null takes it out again. The rest of the prompt stays.
 */
export function applyWritingStyle(
  userPrompt: string | null,
  style: WritingStyle | null,
  customStyle: string | null,
): string | null {
  const others = (userPrompt ?? "")
    .split("\n\n")
    .filter((paragraph) => paragraph && !paragraph.startsWith(OPENING));
  const instruction =
    style === "custom"
      ? customStyle && describeCustom(customStyle)
      : style && INSTRUCTIONS[style];
  const paragraphs = instruction
    ? [...others, `${OPENING} ${instruction}`]
    : others;
  return paragraphs.length > 0 ? paragraphs.join("\n\n") : null;
}
