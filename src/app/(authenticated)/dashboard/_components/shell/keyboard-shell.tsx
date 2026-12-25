"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { followKeyboard } from "./follow-keyboard";
import { KEYBOARD_MOVE } from "./keyboard-move";

/**
 * The fixed frame of the app. Where the browser doesn't resize the page for the
 * keyboard, it follows `visualViewport` instead, so header, thread and composer
 * share what is visible. It has `data-keyboard="open"` while the keyboard is up.
 */
export function KeyboardShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const shell = ref.current;
    if (!shell) return;
    return followKeyboard(shell, (distance) =>
      shell.dispatchEvent(new CustomEvent(KEYBOARD_MOVE, { detail: distance })),
    );
  }, []);

  return (
    <div
      ref={ref}
      data-shell=""
      className="group/shell fixed inset-x-0 top-0 h-dvh"
    >
      {children}
    </div>
  );
}
