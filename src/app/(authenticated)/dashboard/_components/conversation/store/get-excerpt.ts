import { splitBubbles } from "~/server/api/routers/conversation/split-bubbles";
import type { ThreadMessage } from "~/server/api/routers/conversation/thread-message";

const MAX_CHARS = 300;

/** What a quote of this bubble says until the server writes its own. */
export function getExcerpt(message: ThreadMessage, bubbleKey: string): string {
  const text =
    message.role === "user"
      ? message.parts
          .flatMap((part) => (part.type === "text" ? [part.text] : []))
          .join(" ")
      : (splitBubbles(message.parts).find(({ key }) => key === bubbleKey)
          ?.text ?? "");
  return Array.from(text).slice(0, MAX_CHARS).join("") || "Photo";
}
