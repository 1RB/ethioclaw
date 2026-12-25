"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { onRowsShift } from "../conversation/store/thread-signals";
import { getPressStart } from "./last-press";

/** Whoever pressed before this long after the buttons came didn't mean them. */
const GUARD_MS = 200;
/** Less than this, and a finger still hits what it was aimed at. */
const MIN_SHIFT = 4;

interface GuardedButtonsProps {
  /** With another number they are other buttons, in the same place. */
  version?: number;
  className?: string;
  children: ReactNode;
}

/**
 * Buttons that come up on their own, maybe right under a finger that was about
 * to do something else, or that move or change under it. That one press does
 * nothing. Keys and screen readers always count, since nobody hits a new button
 * with them by accident. The thread keeps them in sight by their `data-decide`.
 */
export function GuardedButtons({
  version = 0,
  className,
  children,
}: GuardedButtonsProps) {
  const arrivedAtRef = useRef(Infinity);
  useLayoutEffect(() => {
    arrivedAtRef.current = performance.now();
  }, [version]);

  const ref = useRef<HTMLDivElement>(null);
  const shiftedAtRef = useRef(-Infinity);
  useEffect(
    () =>
      onRowsShift((distance) => {
        if (Math.abs(distance) < MIN_SHIFT) return;
        if (!ref.current?.closest("[data-row]")) return;
        shiftedAtRef.current = performance.now();
      }),
    [],
  );

  const handleClick = (event: MouseEvent) => {
    const pressedAt = getPressStart(event.nativeEvent);
    if (pressedAt === null) return;
    // A finger that was down on them already hit what it wanted
    const sinceShift = pressedAt - shiftedAtRef.current;
    const isMeant =
      pressedAt >= arrivedAtRef.current + GUARD_MS &&
      (sinceShift < 0 || sinceShift >= GUARD_MS);
    if (isMeant) return;
    event.preventDefault();
    event.stopPropagation();
  };
  // One that is held down is one press, and not another try each time
  const handleKeyDown = (event: KeyboardEvent) => {
    const { target, key, repeat } = event;
    if (repeat && key === "Enter" && target instanceof HTMLButtonElement) {
      event.preventDefault();
    }
  };

  return (
    <div
      ref={ref}
      data-decide
      data-card-part
      className={className}
      onClickCapture={handleClick}
      onKeyDownCapture={handleKeyDown}
    >
      {children}
    </div>
  );
}
