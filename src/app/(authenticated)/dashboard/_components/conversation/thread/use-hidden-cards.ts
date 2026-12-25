"use client";

import { useCallback, useState, type RefObject } from "react";
import type { CardState } from "~/server/api/routers/conversation/card-state";
import { isHeldBack } from "../store/thread-signals";
import { useConversation } from "../store/use-conversation";
import { DECIDE_BUTTONS, type ScrollKeeper } from "./scroll-keeper";

/**
 * Which undecided requests can't be seen, from the top down, and whether the
 * buttons of one are where the arrow to the end would lie over them. Call `check`
 * whenever that may change.
 */
export function useHiddenCards(keeperRef: RefObject<ScrollKeeper | null>): {
  hidden: CardState[];
  hasButtonsInCorner: boolean;
  check: () => void;
} {
  const pending = useConversation((state) => state.pending);
  const [hiddenIds, setHiddenIds] = useState("");
  const [hasButtonsInCorner, setHasButtonsInCorner] = useState(false);

  const check = useCallback(() => {
    const keeper = keeperRef.current;
    if (!keeper) return;
    const cards = [
      ...document.querySelectorAll<HTMLElement>(
        "[data-bubble][data-approval-id]",
      ),
    ];
    const place = ({ id }: CardState) =>
      cards.findIndex(({ dataset }) => dataset.approvalId === id);
    const ids = [...pending]
      .sort((a, b) => place(a) - place(b))
      .filter((card) => {
        if (isHeldBack(card.id)) return false;
        const element = cards[place(card)];
        return !element || !keeper.isVisible(element);
      })
      .map(({ id }) => id);
    setHiddenIds(ids.join(" "));
    setHasButtonsInCorner(
      cards.some((card) => {
        const buttons = card.querySelector(DECIDE_BUTTONS);
        return buttons !== null && keeper.isInCorner(buttons);
      }),
    );
  }, [keeperRef, pending]);

  const hidden = hiddenIds
    .split(" ")
    .flatMap((id) => pending.find((card) => card.id === id) ?? []);
  return { hidden, hasButtonsInCorner, check };
}
