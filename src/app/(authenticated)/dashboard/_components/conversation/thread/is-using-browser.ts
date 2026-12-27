import type { ConversationState } from "../contract";

/** Whether the last thing the running reply does is in the browser. */
export function isUsingBrowser({ messages, run }: ConversationState): boolean {
  const reply = messages[messages.length - 1];
  if (!run || reply?.id !== run.replyId) return false;
  const last = reply.parts[reply.parts.length - 1];
  return last?.type === "dynamic-tool" && last.toolName.startsWith("browser_");
}
