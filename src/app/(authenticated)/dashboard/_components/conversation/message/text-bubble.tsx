"use client";

import { memo, useLayoutEffect, useRef, useState } from "react";
import { cn } from "~/lib/utils";
import { HoverActions } from "../actions/hover-actions";
import { MessageGestures } from "../actions/message-gestures";
import { ReactionBadge } from "../actions/reaction-badge";
import { TouchActions } from "../actions/touch-actions";
import type { ThreadItem } from "../contract";
import { GLIDE, hasReducedMotion } from "../thread/glide";
import { getBubbleClass } from "./bubble-shape";
import { takeDots } from "./dots-size";
import { MarkdownText } from "./markdown-text";

interface TextBubbleProps {
  message: ThreadItem;
  bubbleKey: string;
  text: string;
  isWide: boolean;
  isGrowing: boolean;
  /** It came in while the thread was open, so it may move in. */
  isNew: boolean;
  /** It stands where the dots were, and opens from their size. */
  opensFromDots: boolean;
  /** The last bubble carries the control for the whole message. */
  isLast: boolean;
  joinsAbove: boolean;
  joinsBelow: boolean;
}

const OPEN_MS = 220;
const CORNER = "round var(--radius-bubble)";

/** One bubble of a reply. */
export const TextBubble = memo(function TextBubble({
  message,
  bubbleKey,
  text,
  isWide,
  isGrowing,
  isNew,
  opensFromDots,
  isLast,
  joinsAbove,
  joinsBelow,
}: TextBubbleProps) {
  // Decided once, so nothing moves again when the message changes later.
  const [movesIn] = useState(isNew);

  const shapeRef = useRef<HTMLDivElement>(null);
  const [opens] = useState(opensFromDots);
  useLayoutEffect(() => {
    const shape = shapeRef.current;
    const dots = opens && takeDots();
    if (!shape || !dots) return;
    shape.firstElementChild?.animate({ opacity: [0, 1] }, 120);
    if (hasReducedMotion()) return;
    const right = Math.max(0, shape.offsetWidth - dots.width);
    const bottom = Math.max(0, shape.offsetHeight - dots.height);
    shape.animate(
      {
        clipPath: [
          `inset(0 ${right}px ${bottom}px 0 ${CORNER})`,
          `inset(0 ${CORNER})`,
        ],
      },
      { duration: OPEN_MS, easing: GLIDE.easing },
    );
  }, [opens]);

  return (
    <div className="group/bubble flex items-center gap-1">
      <MessageGestures
        message={message}
        bubbleKey={bubbleKey}
        className={cn(
          // Room for Stop, and later for the control that takes its place.
          "rounded-bubble max-w-[min(100%-2.75rem,40rem)]",
          isWide && "w-full max-w-[calc(100%-2.75rem)]",
          movesIn && "animate-bubble-in",
        )}
      >
        <div
          ref={shapeRef}
          className={getBubbleClass({ side: "them", joinsAbove, joinsBelow })}
        >
          <MarkdownText text={text} isGrowing={isGrowing} />
        </div>
        <ReactionBadge message={message} bubbleKey={bubbleKey} />
      </MessageGestures>
      {!isGrowing && <HoverActions message={message} bubbleKey={bubbleKey} />}
      {isLast && (
        // Taller than a one-line bubble, so its height is left out.
        <div className="-ml-1 flex h-10 items-center self-end">
          <TouchActions message={message} />
        </div>
      )}
    </div>
  );
});
