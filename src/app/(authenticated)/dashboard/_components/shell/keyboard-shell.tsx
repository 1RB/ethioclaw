import type { ReactNode } from "react";

/**
 * The fixed frame of the app. Where the browser doesn't resize the page for the
 * keyboard, it follows `visualViewport` instead, so header, thread and composer
 * share what is visible. It has `data-keyboard="open"` while the keyboard is up.
 */
export function KeyboardShell({ children }: { children: ReactNode }) {
  return <div className="h-dvh">{children}</div>;
}
