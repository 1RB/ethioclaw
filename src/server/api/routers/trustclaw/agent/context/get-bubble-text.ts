import { splitBubbles } from "../../../conversation/split-bubbles";
import type { StoredPart } from "../stored-content.schema";

const MAX_CHARS = 300;

/** The text of one bubble, or of the whole message for "" or an unknown key. */
export function getBubbleText(parts: StoredPart[], bubbleKey: string): string {
  const bubbles = splitBubbles(
    parts.map((part) =>
      part.type === "dynamic-tool"
        ? { ...part, isTrimmed: false }
        : part.type === "text"
          ? part
          : { type: "audio" as const },
    ),
  );
  const bubble = bubbleKey && bubbles.find(({ key }) => key === bubbleKey);
  const text = bubble
    ? bubble.text
    : parts
        .flatMap((part) => (part.type === "text" ? [part.text] : []))
        .join("\n\n");
  const chars = Array.from(text.trim());
  return chars.length > MAX_CHARS
    ? `${chars.slice(0, MAX_CHARS).join("")}…`
    : chars.join("");
}
