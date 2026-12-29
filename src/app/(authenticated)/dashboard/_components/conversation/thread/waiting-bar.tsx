"use client";

import { TODAY_PATH } from "../../shell/screens";
import { useShell } from "../../shell/shell-context";
import type { CardState } from "~/server/api/routers/conversation/card-state";
import { useConversationActions } from "../store/use-conversation-actions";

interface WaitingBarProps {
  /** The undecided requests that can't be seen right now. */
  cards: CardState[];
}

/** Says that something waits further up. It leads there and decides nothing. */
export function WaitingBar({ cards }: WaitingBarProps) {
  const { jumpTo } = useConversationActions();
  const { openDoor } = useShell();
  const [card] = cards;
  if (!card) return null;

  const handleReview = () => {
    const { id, messageId } = card;
    if (messageId) void jumpTo({ messageId, bubbleKey: "", approvalId: id });
    else openDoor(TODAY_PATH);
  };

  return (
    <button
      type="button"
      onClick={handleReview}
      className="press glass bg-popover text-foreground focus-visible:ring-ring pointer-events-auto flex h-11 min-w-0 flex-1 items-center gap-3 rounded-full px-4 text-left backdrop-filter-none outline-none [--press-scale:0.99] focus-visible:ring-2"
    >
      <span className="bg-signal size-2 shrink-0 rounded-full" />
      <span className="text-row min-w-0 flex-1 truncate">
        {cards.length === 1 ? card.title : `${cards.length} waiting for you`}
      </span>
      <span className="text-row shrink-0 font-medium">Review</span>
    </button>
  );
}
