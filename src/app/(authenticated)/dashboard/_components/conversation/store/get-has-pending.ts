import type { ConversationState } from "../contract";
import { getReplyBlocks } from "../message/get-reply-blocks";

/** Whether a request waits. A new one is in its message before the list has it. */
export function getHasPending({
  pending,
  messages,
  cards,
}: ConversationState): boolean {
  if (pending.length > 0) return true;
  const last = messages[messages.length - 1];
  if (last?.role !== "assistant") return false;
  return getReplyBlocks(last).some(
    (block) => block.type === "card" && !cards[block.approvalId],
  );
}
