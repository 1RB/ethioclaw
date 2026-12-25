"use client";

import {
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type ReactNode,
} from "react";
import { getPressStart } from "./last-press";

/** Whoever pressed before this long after the buttons came didn't mean them. */
const GUARD_MS = 200;

interface GuardedButtonsProps {
  className?: string;
  children: ReactNode;
}

/**
 * Buttons that come up on their own, maybe right under a finger that was about
 * to do something else. That one press does nothing. Keys and screen readers
 * always count, since nobody hits a new button with them by accident. The thread
 * keeps them in sight by their `data-decide`.
 */
export function GuardedButtons({ className, children }: GuardedButtonsProps) {
  const arrivedAtRef = useRef(Infinity);
  useLayoutEffect(() => {
    arrivedAtRef.current = performance.now();
  }, []);

  const handleClick = (event: MouseEvent) => {
    const pressedAt = getPressStart(event.nativeEvent);
    if (pressedAt === null || pressedAt >= arrivedAtRef.current + GUARD_MS) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div data-decide className={className} onClickCapture={handleClick}>
      {children}
    </div>
  );
}
