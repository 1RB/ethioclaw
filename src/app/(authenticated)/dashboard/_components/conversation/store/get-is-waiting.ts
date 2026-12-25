import type { ConversationState } from "../contract";

/** Whether their newest message is out and nothing has answered it yet. */
export function getIsWaiting({ messages }: ConversationState): boolean {
  const last = messages[messages.length - 1];
  return (
    last?.role === "user" &&
    !last.unsent &&
    !last.unanswered &&
    (last.delivery === "sending" || last.delivery === "sent")
  );
}
