import { splitBubbles } from "~/server/api/routers/conversation/split-bubbles";
import type { BubbleTarget, ThreadItem } from "../contract";

/** The text of one bubble, or of the whole message for the key "". */
export function getBubbleText(
  message: ThreadItem,
  { bubbleKey }: Pick<BubbleTarget, "bubbleKey">,
): string {
  if (message.role === "user") {
    return message.parts
      .flatMap((part) => (part.type === "text" ? [part.text] : []))
      .join("\n\n");
  }
  const bubbles = splitBubbles(message.parts);
  return bubbles
    .filter(({ key }) => bubbleKey === "" || key === bubbleKey)
    .map(({ text }) => text.trim())
    .join("\n\n");
}
