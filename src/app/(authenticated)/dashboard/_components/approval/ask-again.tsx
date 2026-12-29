"use client";

import { Button } from "~/components/ui/button";
import { useConversation } from "../conversation/store/use-conversation";
import { useConversationActions } from "../conversation/store/use-conversation-actions";
import { useDailyLimit } from "../conversation/store/use-daily-limit";
import { focusRegion } from "../shell/focus-region";

interface AskAgainProps {
  approvalId: string;
  /** Some of it was done, and must not be done twice. */
  isPartlyDone: boolean;
}

/**
 * The way on after a request that failed, until something else followed: their
 * own words, a new request or a reply that is under way. Not if it may have
 * gone through: that status is another one here.
 */
export function AskAgain({ approvalId, isPartlyDone }: AskAgainProps) {
  const { send } = useConversationActions();
  const isClosed = useDailyLimit() !== null;
  const messageId = useConversation(({ cards, messages, run }) => {
    const card = cards[approvalId];
    if (run || card?.status !== "failed" || !card.messageId) return null;
    const place = messages.findIndex(({ id }) => id === card.messageId);
    if (place < 0) return null;
    const later = messages.slice(place + 1);
    const hasNewCard = Object.values(cards).some((other) =>
      later.some(({ id }) => id === other.messageId),
    );
    const isAnswered = later.some(({ role }) => role === "user");
    return hasNewCard || isAnswered ? null : card.messageId;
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
          text: isPartlyDone ? "Try again only what failed" : "Try again",
          quote: { id: messageId, bubbleKey: "", approvalId },
        });
      }}
    >
      {isPartlyDone ? "Ask to try the rest again" : "Ask to try again"}
    </Button>
  );
}
