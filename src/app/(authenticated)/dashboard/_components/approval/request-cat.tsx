"use client";

import { useEffect, useRef, useState } from "react";
import { CardCat, type CardCatState } from "~/components/cat/card-cat";

interface RequestCatProps {
  /** Null while it isn't on this card. */
  state: CardCatState | null;
  hasEntrance: boolean;
}

/** How long it stays away. With the start of its climb, until it has sunk behind the other card. */
const WAY_MS = 200;

interface Press {
  /** The middle of the button, from 0 at the left edge of the card to 1. */
  at: number;
  isYes: boolean;
}

/** The cat on a request. It looks at the button that a finger is on. */
export function RequestCat({ state, hasEntrance }: RequestCatProps) {
  const markRef = useRef<HTMLSpanElement>(null);
  const [press, setPress] = useState<Press | null>(null);
  const isHere = state !== null && state !== "done" && state !== "skipped";
  // One that comes to a card which was there before always climbs up, also if it
  // sank behind that very card a moment ago
  const [visit, setVisit] = useState({ isHere, count: 0, isComing: false });
  if (visit.isHere !== isHere) {
    const count = visit.count + (isHere ? 1 : 0);
    setVisit({ isHere, count, isComing: isHere });
  }
  const { count, isComing } = visit;
  useEffect(() => {
    if (!isComing) return;
    const timer = setTimeout(
      () => setVisit((now) => ({ ...now, isComing: false })),
      WAY_MS,
    );
    return () => clearTimeout(timer);
  }, [count, isComing]);

  useEffect(() => {
    const shell = markRef.current?.parentElement;
    if (!isHere || !shell) return;
    const look = () => {
      const button = shell.querySelector("[data-decide] [data-pressed]");
      const card = button?.closest("article");
      if (!button || !card) return setPress(null);
      const edge = card.getBoundingClientRect();
      const { left, width } = button.getBoundingClientRect();
      setPress({
        at: (left + width / 2 - edge.left) / edge.width,
        isYes: button.hasAttribute("data-yes"),
      });
    };
    const observer = new MutationObserver(look);
    observer.observe(shell, {
      subtree: true,
      attributeFilter: ["data-pressed"],
    });
    return () => observer.disconnect();
  }, [isHere]);

  return (
    <>
      <span ref={markRef} hidden />
      {state && (
        <CardCat
          key={count}
          state={isComing ? "hidden" : state}
          hasEntrance={hasEntrance}
          look={press?.at ?? null}
          isPressed={press?.isYes ?? false}
        />
      )}
    </>
  );
}
