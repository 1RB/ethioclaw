"use client";

import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import type { CardCatState } from "~/components/cat/card-cat";
import { focusRegion } from "../shell/focus-region";
import { CardMotion } from "./card-motion";
import { RequestCat } from "./request-cat";

interface RequestCardProps {
  title: string;
  /** Names what the card shows. With another name it moves to its new height. */
  shape: string;
  /** Whether that comes from the person: a decision, or Edit. */
  isAnswer: boolean;
  /** Null for a card without the cat. */
  cat: CardCatState | null;
  hasEntrance: boolean;
  /** The person decided it here, so the button that had the focus is gone. */
  isDecidedHere: boolean;
  /** Each one a `CardPart`. */
  children: ReactNode;
}

/** Until the card has closed. Nothing has to be measured on its way. */
const FOCUS_MS = 380;

/** A request with the cat on it, in the thread and in the sample on the landing page. */
export function RequestCard({
  title,
  shape,
  isAnswer,
  cat,
  hasEntrance,
  isDecidedHere,
  children,
}: RequestCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!isDecidedHere) return;
    const timer = setTimeout(() => {
      if (document.activeElement === document.body) {
        focusRegion(cardRef.current);
      }
    }, FOCUS_MS);
    return () => clearTimeout(timer);
  }, [isDecidedHere]);

  return (
    <CardMotion
      shape={`${shape} ${cat && getHasRoom(cat) ? "cat" : ""}`}
      isAnswer={isAnswer}
    >
      <RequestCat state={cat} hasEntrance={hasEntrance} />
      <article
        ref={cardRef}
        aria-label={title}
        className="border-border bg-card rounded-panel focus-visible:ring-ring in-data-highlighted:ring-ring/50 @container relative z-1 w-full min-w-0 border p-4 transition-shadow duration-200 outline-none focus-visible:ring-2 in-data-highlighted:ring-4 data-moving:border-transparent data-moving:bg-transparent"
      >
        {children}
      </article>
    </CardMotion>
  );
}

const getHasRoom = (cat: CardCatState) => cat !== "done" && cat !== "skipped";

/**
 * Something on the card that stays, comes or goes in one piece while the card gets
 * another height. What stays needs the same key.
 */
export function CardPart(props: ComponentProps<"div">) {
  return <div data-card-part="" {...props} />;
}
