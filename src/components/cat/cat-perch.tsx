"use client";

import { useState } from "react";
import type { CatState } from "./cat-state";
import { PerchedCat } from "./perched-cat";

interface CatPerchProps {
  /** What it says, up to about 26 characters. Leave it out for a short cat. */
  sentence?: string;
  state?: CatState;
  /** For a card that arrives just now. Without it, the cat is simply there. */
  hasEntrance?: boolean;
  className?: string;
}

/**
 * The cat on the top edge of a card. Put it right before the card, in the same
 * box: it keeps 42 px of height, and its paw reaches 22 px into the card, so the
 * card needs `pt-6`. When it is `gone` it gives the height back in the same
 * frame, so set that together with what else changes in the card.
 */
export function CatPerch({
  sentence = "",
  state = "waiting",
  hasEntrance = false,
  className,
}: CatPerchProps) {
  const [isAway, setIsAway] = useState(state === "gone");
  if (isAway && state !== "gone") setIsAway(false);
  if (isAway) return null;

  return (
    <PerchedCat
      sentence={sentence}
      state={state}
      hasEntrance={hasEntrance}
      onGone={() => setIsAway(true)}
      className={className}
    />
  );
}
