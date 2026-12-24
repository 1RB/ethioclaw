import { splitBubbles } from "../../conversation/split-bubbles";

function split(text: string) {
  return splitBubbles([{ type: "text", text }]);
}

/**
 * If the text that was added starts another bubble, returns the text up to that
 * point. Null while the bubble that is being written goes on.
 */
export function cutAtBubble(text: string, added: string): string | null {
  const before = split(text).length;
  const bubbles = split(text + added);
  if (before === 0 || bubbles.length <= before) return null;

  const next = bubbles[before]?.text ?? "";
  const start = (text + added).lastIndexOf(next);
  return (text + added).slice(0, Math.max(start, text.length)).trimEnd();
}
