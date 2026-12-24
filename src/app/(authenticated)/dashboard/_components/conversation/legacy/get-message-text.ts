import type { UIMessage } from "@ai-sdk/react";
import { isToolUIPart } from "ai";
import { stripToolResultEchoes } from "~/server/api/routers/trustclaw/agent/strip-tool-echoes";

export function getMessageText(message: UIMessage): string {
  return message.parts
    .flatMap((part) =>
      part.type === "text" ? [stripToolResultEchoes(part.text)] : [],
    )
    .filter(Boolean)
    .join("\n\n");
}

/** What the assistant said once its work was done, without the running commentary. */
export function getClosingText(message: UIMessage): string {
  const lastTool = message.parts.map(isToolUIPart).lastIndexOf(true);
  const closing = getMessageText({
    ...message,
    parts: message.parts.slice(lastTool + 1),
  });
  return closing || getMessageText(message);
}
