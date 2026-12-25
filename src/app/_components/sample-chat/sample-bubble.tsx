"use client";

import { useCallback, useRef } from "react";
import { Ellipsis, SmilePlus } from "lucide-react";
import { getBubbleClass } from "~/app/(authenticated)/dashboard/_components/conversation/message/bubble-shape";
import { cn } from "~/lib/utils";
import { BubbleMenu } from "./bubble-menu";
import type { Reaction } from "./sample-script";
import { useHold } from "./use-hold";

interface SampleBubbleProps {
  side: "me" | "them";
  text: string;
  badge: Reaction | null;
  joinsAbove: boolean;
  joinsBelow: boolean;
  isNew: boolean;
  /** The newest of its side shows its control on touch too. */
  isNewest: boolean;
  menu: "above" | "below" | null;
  onMenu: (menu: "above" | "below" | null) => void;
  onReact: (reaction: Reaction) => void;
  onUnsend: () => void;
}

/** The reactions and the space around them. */
const MENU_ROOM = 72;

export function SampleBubble({
  side,
  text,
  badge,
  joinsAbove,
  joinsBelow,
  isNew,
  isNewest,
  menu,
  onMenu,
  onReact,
  onUnsend,
}: SampleBubbleProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const isMe = side === "me";

  const open = () => {
    const box = boxRef.current;
    const scroller = box?.closest("[data-scroller]");
    if (!box || !scroller) return;
    const room =
      box.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    onMenu(room < MENU_ROOM ? "below" : "above");
  };
  const close = useCallback(
    (keepsFocus: boolean) => {
      onMenu(null);
      if (keepsFocus) buttonRef.current?.focus({ preventScroll: true });
    },
    [onMenu],
  );
  const toggle = () => (menu ? close(true) : open());
  const hold = useHold(toggle);
  const Icon = isMe ? Ellipsis : SmilePlus;

  return (
    <div
      data-bubble-row
      className={cn(
        "group/bubble flex items-center gap-1",
        isMe && "flex-row-reverse",
        badge && "pt-4",
        menu && "relative z-10",
        isNew &&
          (isMe
            ? "animate-bubble-send origin-bottom-right"
            : "animate-bubble-in"),
      )}
    >
      <div
        ref={boxRef}
        className="relative max-w-[min(100%-2.75rem,40rem)] min-w-0"
      >
        <div
          {...hold}
          className={cn(
            getBubbleClass({ side, joinsAbove, joinsBelow }),
            "bubble-press bubble-touch text-bubble w-fit cursor-default [overflow-wrap:anywhere] [&_*]:cursor-text",
          )}
        >
          <span className="sr-only">{isMe ? "You: " : "claw.et: "}</span>
          <span>{text}</span>
        </div>
        {badge && (
          <span
            key={badge}
            role="img"
            aria-label={isMe ? "claw.et reacted: Thumbs up" : "You reacted"}
            className={cn(
              "bg-popover border-border animate-reaction-in absolute -top-4 z-10 flex h-6 min-w-8 items-center justify-center rounded-full border px-1.5 text-sm leading-none [animation-delay:120ms]",
              isMe ? "-left-2" : "-right-2",
            )}
          >
            {badge}
          </span>
        )}
        {menu && (
          <BubbleMenu
            side={side}
            isBelow={menu === "below"}
            reaction={badge}
            onReact={(reaction) => {
              onReact(reaction);
              close(true);
            }}
            onUnsend={onUnsend}
            onClose={close}
          />
        )}
      </div>
      <button
        ref={buttonRef}
        type="button"
        aria-label={isMe ? `Actions for: ${text}` : `React to: ${text}`}
        aria-expanded={menu !== null}
        onClick={toggle}
        className={cn(
          "press text-muted-foreground hover:text-foreground focus-visible:ring-ring -my-0.5 flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:opacity-100 focus-visible:ring-2",
          isMe ? "-mr-1" : "-ml-1",
          !isNewest &&
            "opacity-0 group-hover/bubble:opacity-100 pointer-coarse:pointer-events-none",
        )}
      >
        <Icon aria-hidden className="size-5" />
      </button>
    </div>
  );
}
