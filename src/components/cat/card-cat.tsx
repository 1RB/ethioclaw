"use client";

import { useRef, type CSSProperties } from "react";
import { cn } from "~/lib/utils";
import { CatFace } from "./cat-face";
import { CatPaws } from "./cat-paws";
import { CAT } from "./cat-shapes";
import { useArrival } from "./use-arrival";
import { useBlink } from "./use-blink";
import { useStartle } from "./use-startle";

/**
 * - `hidden`: on its way from another card, its room is kept
 * - `waiting`: both paws on the card, until the person answers
 * - `letting-go`: the yes is on its way, the paws are off the card
 * - `skipping`: the no is on its way, the paws are off and it blinks slowly
 * - `pleased`: the yes worked, it closes its eyes happily
 * - `done`: it sinks behind the card, still pleased
 * - `skipped`: it sinks behind the card with its eyes closed
 * - `failed`: paws on the card again, ears back for a moment
 */
export type CardCatState =
  | "hidden"
  | "waiting"
  | "letting-go"
  | "skipping"
  | "pleased"
  | "done"
  | "skipped"
  | "failed";

interface CardCatProps {
  state?: CardCatState;
  /** For a card that arrives just now. Without it, the cat is simply there. */
  hasEntrance?: boolean;
  /** The button under the finger: 0 is the left edge of the card, 1 the right one. */
  look?: number | null;
  /** The finger is on the button that says yes, so the paws loosen. */
  isPressed?: boolean;
  className?: string;
}

/** Where the head is, and how far the pupils can go to either side. */
const HEAD_AT = 0.15;
const FARTHEST = 5;

/**
 * The cat that lies on the top edge of a card. It goes right before the card, in
 * a box that is `relative isolate`. The card is `relative z-1` and opaque, as the
 * body is behind it and only the paws are in front.
 *
 * It keeps its room above the card until it is `done` or `skipped`. Then it gives
 * all of it back in that same frame and sinks from the card's edge, wherever that is.
 */
export function CardCat({
  state = "waiting",
  hasEntrance = false,
  look = null,
  isPressed = false,
  className,
}: CardCatProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isGone = state === "done" || state === "skipped";
  const isHolding = state === "waiting" || state === "failed";
  const arrival = useArrival(ref, state, hasEntrance);
  const isStartled = useStartle(state === "failed");
  useBlink(ref, isHolding);

  const lookX = Math.max(-1, Math.min(1, ((look ?? 0) - HEAD_AT) * 2.4));

  return (
    <div
      ref={ref}
      aria-hidden
      data-state={state}
      data-arrival={arrival}
      data-look={look === null ? undefined : ""}
      data-pressed={isPressed && isHolding ? "" : undefined}
      data-startled={isStartled ? "" : undefined}
      style={{ "--look-x": `${lookX * FARTHEST}px` } as CSSProperties}
      className={cn(
        "cat card-cat pointer-events-none relative forced-color-adjust-none",
        !isGone && "card-cat-room",
        className,
      )}
    >
      <div className="card-cat-place z-0">
        <div className="cat-body absolute inset-0">
          <svg viewBox="0 -100 112 100" className="card-cat-shoulder">
            <path d={CAT.shoulder} />
          </svg>
          {/* Not a box: that would snap to whole pixels, and the back get a step */}
          <svg
            viewBox="0 0 1 100"
            preserveAspectRatio="none"
            className="card-cat-bar"
          >
            <rect y={44} width={1} height={56} />
          </svg>
          <svg viewBox="-2 -100 192 100" className="card-cat-rump">
            <g transform="translate(104 -8.5)">
              <g className="cat-tail">
                <path d={CAT.tail} transform="translate(-104 8.5)" />
              </g>
            </g>
            <path d={CAT.rump} />
          </svg>
        </div>
        <svg viewBox="-78 -100 156 100" className="cat-head card-cat-head">
          <CatFace />
        </svg>
      </div>
      <div className="card-cat-place z-2">
        <svg viewBox="-78 0 156 24" className="card-cat-paws">
          <CatPaws />
        </svg>
      </div>
    </div>
  );
}
