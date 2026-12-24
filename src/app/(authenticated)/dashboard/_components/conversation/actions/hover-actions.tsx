"use client";

import type { ThreadItem } from "../contract";

interface HoverActionsProps {
  message: ThreadItem;
  /** The bubble this belongs to, "" for the whole message. */
  bubbleKey: string;
  /** The card this belongs to, if it is one. */
  approvalId?: string;
}

/** React, Reply and More beside a bubble, for a mouse or keyboard. */
export function HoverActions(_props: HoverActionsProps) {
  return null;
}
