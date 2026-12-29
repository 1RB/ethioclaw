"use client";

import { Button } from "~/components/ui/button";
import { useConversation } from "../conversation/store/use-conversation";
import { useConversationActions } from "../conversation/store/use-conversation-actions";
import { useDailyLimit } from "../conversation/store/use-daily-limit";
import { focusRegion } from "../shell/focus-region";

/**
 * The way on after a request that failed, until they wrote something after it.
 * Not if it may have gone through: that status is another one here.
 */
export function AskAgain({ approvalId }: { approvalId: string }) {
  const { send } = useConversationActions();
  const isClosed = useDailyLimit() !== null;
  const messageId = useConversation(({ cards, messages }) => {
    const card = cards[approvalId];
    if (card?.status !== "failed" || !card.messageId) return null;
    const place = messages.findIndex(({ id }) => id === card.messageId);
    const isOpen =
      place >= 0 && !messages.slice(place).some(({ role }) => role === "user");
    return isOpen ? card.messageId : null;
  });
  if (!messageId || isClosed) return null;

  return (
    <Button
      variant="outline"
      size="fit"
      className="relative mt-3"
      onClick={({ currentTarget }) => {
        focusRegion(currentTarget.closest("article"));
        send({
          text: "Try again",
          quote: { id: messageId, bubbleKey: "", approvalId },
        });
      }}
    >
      Ask to try again
    </Button>
  );
}
