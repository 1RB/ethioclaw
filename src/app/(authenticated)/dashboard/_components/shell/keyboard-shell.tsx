"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { followKeyboard } from "./follow-keyboard";

/**
 * The fixed frame of the app. Where the browser doesn't resize the page for the
 * keyboard, it follows `visualViewport` instead, so header, thread and composer
 * share what is visible. It has `data-keyboard="open"` while the keyboard is up.
 */
export function KeyboardShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => (ref.current ? followKeyboard(ref.current) : undefined), []);

  return (
    <div ref={ref} className="group/shell fixed inset-x-0 top-0 h-dvh">
      {children}
    </div>
  );
}
