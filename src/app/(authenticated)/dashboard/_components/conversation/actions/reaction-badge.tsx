"use client";

import type { ThreadItem } from "../contract";

interface ReactionBadgeProps {
  message: ThreadItem;
  /** The bubble this belongs to, "" for the whole message. */
  bubbleKey: string;
}

/**
 * The reactions of one bubble, unconfirmed ones included. The row reserves their
 * space. Those with the key "" count for the whole message and show once, at its
 * end, however many cards it has.
 */
export function ReactionBadge(_props: ReactionBadgeProps) {
  return null;
}
