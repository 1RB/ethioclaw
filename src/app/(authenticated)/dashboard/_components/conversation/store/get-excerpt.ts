import { splitBubbles } from "~/server/api/routers/conversation/split-bubbles";
import type { MessageQuote } from "~/server/api/routers/conversation/send-message.schema";
import type { ThreadMessage } from "~/server/api/routers/conversation/thread-message";
import { describeFiles } from "../files/describe-files";
import { getTargetFiles } from "../files/get-target-files";

const MAX_CHARS = 300;

function getWords({ role, parts }: ThreadMessage, bubbleKey: string): string {
  if (role === "user") {
    return parts
      .flatMap((part) => (part.type === "text" ? [part.text] : []))
      .join(" ");
  }
  return splitBubbles(parts)
    .filter(({ key }) => bubbleKey === "" || key === bubbleKey)
    .map(({ text }) => text)
    .join(" ");
}

/** What a quote of this bubble says until the server writes its own. */
export function getExcerpt(
  message: ThreadMessage,
  { bubbleKey, fileId }: Pick<MessageQuote, "bubbleKey" | "fileId">,
): string {
  const words = fileId ? "" : getWords(message, bubbleKey);
  return (
    Array.from(words).slice(0, MAX_CHARS).join("") ||
    describeFiles(getTargetFiles(message, { bubbleKey, fileId }))
  );
}
