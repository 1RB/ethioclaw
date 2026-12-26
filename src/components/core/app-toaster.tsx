"use client";

import type { CSSProperties } from "react";
import { useTheme } from "next-themes";
import { Toaster } from "sonner";
import { AboveModals } from "./above-modals";
import { TOAST_LAYER_ID } from "./toast-layer";

const OFFSET = {
  // Below the header
  top: "calc(env(safe-area-inset-top) + 68px)",
  bottom: "calc(var(--toast-inset, env(safe-area-inset-bottom)) + 12px)",
  left: 12,
  right: 12,
};

const COLORS = {
  "--normal-bg": "var(--popover)",
  "--normal-text": "var(--popover-foreground)",
  "--normal-border": "var(--border)",
  "--border-radius": "var(--radius-control)",
} as CSSProperties;

/** One toast at a time, above the composer where there is one. */
export function AppToaster() {
  const { resolvedTheme } = useTheme();

  return (
    <AboveModals id={TOAST_LAYER_ID}>
      <Toaster
        theme={resolvedTheme === "dark" ? "dark" : "light"}
        position="bottom-center"
        offset={OFFSET}
        mobileOffset={OFFSET}
        visibleToasts={1}
        style={COLORS}
        toastOptions={{ className: "pointer-events-auto font-sans!" }}
      />
    </AboveModals>
  );
}
