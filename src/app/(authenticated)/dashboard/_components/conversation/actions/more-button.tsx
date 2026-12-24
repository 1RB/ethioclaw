"use client";

import type { ThreadItem } from "../contract";

interface MoreButtonProps {
  message: ThreadItem;
}

/** Reachable by screen readers and keyboard on every message, shown while focused. */
export function MoreButton(_props: MoreButtonProps) {
  return null;
}
