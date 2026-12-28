"use client";

import { useRef } from "react";

const HOLD_MS = 400;
const PRESS_MS = 100;
const TOLERANCE = 10;

/** Hold with a finger, or a plain tap or click. Scrolling and selecting win. */
export function useHold(onOpen: () => void) {
  const pressRef = useRef<{
    x: number;
    y: number;
    timers: ReturnType<typeof setTimeout>[];
  } | null>(null);
  const didHoldRef = useRef(false);

  const release = (el: HTMLElement) => {
    pressRef.current?.timers.forEach(clearTimeout);
    pressRef.current = null;
    delete el.dataset.pressed;
  };

  return {
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      const el = event.currentTarget;
      didHoldRef.current = false;
      if (event.pointerType === "mouse" || !event.isPrimary) return;
      pressRef.current = {
        x: event.clientX,
        y: event.clientY,
        timers: [
          setTimeout(() => (el.dataset.pressed = ""), PRESS_MS),
          setTimeout(() => {
            release(el);
            didHoldRef.current = true;
            navigator.vibrate?.(10);
            onOpen();
          }, HOLD_MS),
        ],
      };
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      const press = pressRef.current;
      if (!press) return;
      const moved = Math.hypot(
        event.clientX - press.x,
        event.clientY - press.y,
      );
      if (moved > TOLERANCE) release(event.currentTarget);
    },
    onPointerUp: (event: React.PointerEvent<HTMLElement>) =>
      release(event.currentTarget),
    onPointerCancel: (event: React.PointerEvent<HTMLElement>) =>
      release(event.currentTarget),
    onContextMenu: (event: React.MouseEvent<HTMLElement>) => {
      if (didHoldRef.current || pressRef.current) event.preventDefault();
    },
    onClick: () => {
      if (didHoldRef.current) {
        didHoldRef.current = false;
        return;
      }
      if (window.getSelection()?.isCollapsed === false) return;
      onOpen();
    },
  };
}
