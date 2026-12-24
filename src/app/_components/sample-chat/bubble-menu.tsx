"use client";

import { useEffect, useRef } from "react";
import { Undo2 } from "lucide-react";
import { cn } from "~/lib/utils";
import { type Reaction, REACTIONS } from "./sample-script";

interface BubbleMenuProps {
  side: "me" | "them";
  isBelow: boolean;
  reaction: Reaction | null;
  onReact: (reaction: Reaction) => void;
  onUnsend: () => void;
  onClose: (keepsFocus: boolean) => void;
}

/** What the app offers for a bubble: reactions on a reply, Unsend on your own. */
export function BubbleMenu({
  side,
  isBelow,
  reaction,
  onReact,
  onUnsend,
  onClose,
}: BubbleMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isMe = side === "me";

  useEffect(() => {
    ref.current?.querySelector("button")?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const handleDown = ({ target }: PointerEvent) => {
      // Its own bubble and button close it themselves.
      const row = ref.current?.closest("[data-bubble-row]");
      if (target instanceof Node && !row?.contains(target)) onClose(false);
    };
    document.addEventListener("pointerdown", handleDown, true);
    return () => document.removeEventListener("pointerdown", handleDown, true);
  }, [onClose]);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      onClose(true);
      return;
    }
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const buttons = [...(ref.current?.querySelectorAll("button") ?? [])];
    const at = buttons.findIndex((button) => button === document.activeElement);
    buttons[(at + step + buttons.length) % buttons.length]?.focus();
  };

  return (
    <div
      ref={ref}
      role="group"
      aria-label={isMe ? "Message actions" : "React"}
      onKeyDown={handleKeyDown}
      onBlur={({ relatedTarget }) => {
        const menu = ref.current;
        if (!relatedTarget || !menu) return;
        // Lifting the finger after a hold focuses the thread around the menu.
        const isAround = relatedTarget.contains(menu);
        if (!isAround && !menu.contains(relatedTarget)) onClose(false);
      }}
      className={cn(
        "bg-popover border-border shadow-overlay ease-spring-ui absolute z-20 flex w-max border transition-[opacity,scale] duration-[410ms] starting:scale-92 starting:opacity-0",
        isMe
          ? "rounded-panel right-0 overflow-hidden"
          : "left-0 rounded-full p-1",
        isBelow ? "top-full mt-2" : "bottom-full mb-2",
        isMe
          ? isBelow
            ? "origin-top-right"
            : "origin-bottom-right"
          : isBelow
            ? "origin-top-left"
            : "origin-bottom-left",
      )}
    >
      {isMe ? (
        <button
          type="button"
          onClick={onUnsend}
          className="text-row text-destructive hover:bg-accent focus-visible:bg-accent active:bg-accent flex h-11 w-44 items-center justify-between px-4 outline-none"
        >
          Unsend
          <Undo2 aria-hidden className="size-4.5" />
        </button>
      ) : (
        REACTIONS.map(({ emoji, name }) => (
          <button
            key={emoji}
            type="button"
            aria-label={name}
            aria-pressed={reaction === emoji}
            onClick={() => onReact(emoji)}
            className="press hover:bg-accent aria-pressed:bg-accent focus-visible:ring-ring flex size-11 items-center justify-center rounded-full text-2xl leading-none outline-none [--press-scale:0.88] focus-visible:ring-2 max-[22rem]:size-10"
          >
            {emoji}
          </button>
        ))
      )}
    </div>
  );
}
