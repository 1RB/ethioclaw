"use client";

import { useState } from "react";
import { Ellipsis, Reply, SmilePlus } from "lucide-react";
import { Toolbar } from "radix-ui";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { cn } from "~/lib/utils";
import { startReply } from "../composer/composer-focus";
import type { ThreadItem } from "../contract";
import { useDailyLimit } from "../store/use-daily-limit";
import { canReactTo, canReplyTo } from "./can-respond";
import { openMenu } from "./menu-origin";
import { ReactionBar } from "./reaction-bar";

const BUTTON =
  "press text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-ring aria-expanded:bg-accent flex size-8 items-center justify-center rounded-full outline-none focus-visible:ring-2 [&_svg]:size-4";

interface HoverActionsProps {
  message: ThreadItem;
  /** The bubble this belongs to, "" for the whole message. */
  bubbleKey: string;
  /** The card this belongs to, if it is one. */
  approvalId?: string;
  /** The first of the files it belongs to, if the assistant sent them. */
  fileId?: string;
}

/**
 * React, Reply and More beside a bubble, for a mouse or keyboard. They show while
 * the nearest `group/bubble` around them is hovered or has the focus. They are one
 * stop for the Tab key, and the arrow keys move between them.
 */
export function HoverActions({
  message,
  bubbleKey,
  approvalId,
  fileId,
}: HoverActionsProps) {
  const [isReacting, setIsReacting] = useState(false);
  const isClosed = useDailyLimit() !== null;
  if (message.unsent) return null;

  const target = { messageId: message.id, bubbleKey, approvalId, fileId };
  const isMine = message.role === "user";

  return (
    <Popover open={isReacting} onOpenChange={setIsReacting}>
      <Toolbar.Root
        aria-label="Message actions"
        data-active={isReacting ? "" : undefined}
        className={cn(
          "hidden shrink-0 items-center opacity-0 transition-opacity duration-100 group-focus-within/bubble:opacity-100 group-hover/bubble:opacity-100 data-active:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:flex",
          isMine && "flex-row-reverse",
        )}
      >
        {canReactTo(message) && (
          <PopoverTrigger asChild>
            <Toolbar.Button aria-label="React" title="React" className={BUTTON}>
              <SmilePlus />
            </Toolbar.Button>
          </PopoverTrigger>
        )}
        {!isClosed && canReplyTo(message) && (
          <Toolbar.Button
            aria-label="Reply"
            title="Reply"
            onClick={() => startReply(target)}
            className={BUTTON}
          >
            <Reply />
          </Toolbar.Button>
        )}
        <Toolbar.Button
          aria-label="More"
          title="More"
          aria-haspopup="dialog"
          // A key press has no click count.
          onClick={({ detail, currentTarget }) =>
            openMenu(
              target,
              detail === 0 ? "keyboard" : "pointer",
              currentTarget,
            )
          }
          onContextMenu={(event) => {
            event.preventDefault();
            openMenu(target, "keyboard", event.currentTarget);
          }}
          className={BUTTON}
        >
          <Ellipsis />
        </Toolbar.Button>
      </Toolbar.Root>
      <PopoverContent
        side="top"
        align={isMine ? "end" : "start"}
        className="shadow-overlay w-auto rounded-full p-0"
      >
        <ReactionBar
          message={message}
          target={target}
          onPick={() => setIsReacting(false)}
        />
      </PopoverContent>
    </Popover>
  );
}
