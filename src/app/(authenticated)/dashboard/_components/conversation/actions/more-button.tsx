"use client";

import { Ellipsis } from "lucide-react";
import type { ThreadItem } from "../contract";
import { getLastTarget } from "./bubble-element";
import { openMenu } from "./menu-origin";

interface MoreButtonProps {
  message: ThreadItem;
}

/**
 * Reachable by screen readers and keyboard on every message, shown while focused.
 * With a mouse, HoverActions beside each bubble does this instead.
 */
export function MoreButton({ message }: MoreButtonProps) {
  if (message.unsent) return null;

  return (
    <button
      type="button"
      aria-label="More actions for this message"
      aria-haspopup="dialog"
      onClick={() => openMenu(getLastTarget(message.id), "touch")}
      className="bg-popover text-foreground border-border focus-visible:ring-ring sr-only size-11 items-center justify-center rounded-full border outline-none focus-visible:not-sr-only focus-visible:absolute focus-visible:z-10 focus-visible:flex focus-visible:size-11 focus-visible:ring-2 [@media(hover:hover)_and_(pointer:fine)]:hidden"
    >
      <Ellipsis className="size-5" />
    </button>
  );
}
