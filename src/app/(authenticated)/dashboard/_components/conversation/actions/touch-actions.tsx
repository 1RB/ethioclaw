"use client";

import { Ellipsis, SmilePlus } from "lucide-react";
import type { ThreadItem } from "../contract";
import { useConversation } from "../store/use-conversation";
import { getLastTarget } from "./bubble-element";
import { canReactTo } from "./can-respond";
import { openMenu } from "./menu-origin";

interface TouchActionsProps {
  message: ThreadItem;
}

/**
 * The visible control beside the newest settled reply and the newest own message.
 * It shows nothing for any other message.
 */
export function TouchActions({ message }: TouchActionsProps) {
  const isNewest = useConversation(({ messages }) => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const item = messages[i];
      if (
        item?.role === message.role &&
        item.runStatus !== "running" &&
        !item.unsent
      ) {
        return item.id === message.id;
      }
    }
    return false;
  });
  if (!isNewest) return null;

  const canReact = canReactTo(message);
  const Icon = canReact ? SmilePlus : Ellipsis;

  return (
    <button
      type="button"
      // MoreButton says the same to a screen reader, on every message.
      aria-hidden
      tabIndex={-1}
      onClick={() => openMenu(getLastTarget(message.id), "touch")}
      className="press text-muted-foreground active:text-foreground flex size-11 shrink-0 items-center justify-center rounded-full [@media(hover:hover)_and_(pointer:fine)]:hidden"
    >
      <Icon className="size-5" />
    </button>
  );
}
