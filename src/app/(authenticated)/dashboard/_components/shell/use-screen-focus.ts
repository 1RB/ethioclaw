"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { focusRegion } from "./focus-region";
import type { ScreenDepth } from "./screens";

interface ScreenFocusOptions {
  depth: ScreenDepth;
  isPaneOpen: boolean;
  isThreadCovered: boolean;
  mainRef: RefObject<HTMLElement | null>;
  /** Around Info and the pages. */
  sideRef: RefObject<HTMLElement | null>;
  /** Info or the page, whichever shows. */
  paneRef: RefObject<HTMLElement | null>;
}

const focus = (element: HTMLElement | null) =>
  element?.focus({ preventScroll: true });

/**
 * Keeps the focus with the screen that shows: it follows a link into the page it
 * opens, goes back to that link, and to the thread once the pane is closed. While
 * it is somewhere else, such as in the composer, it stays there.
 */
export function useScreenFocus({
  depth,
  isPaneOpen,
  isThreadCovered,
  mainRef,
  sideRef,
  paneRef,
}: ScreenFocusOptions): void {
  const linkRef = useRef<HTMLElement | null>(null);
  const lastRef = useRef({ depth, isPaneOpen, isThreadCovered });

  useLayoutEffect(() => {
    const last = lastRef.current;
    lastRef.current = { depth, isPaneOpen, isThreadCovered };
    // Covering the thread takes the focus along in any case, see AppShell
    if (isThreadCovered && !last.isThreadCovered) return;

    const active = document.activeElement;
    const isInside = sideRef.current?.contains(active) ?? false;
    const isLost = depth !== last.depth && active === document.body;
    if (!isInside && !isLost) return;

    if (depth === 2 && last.depth !== 2) {
      linkRef.current =
        isInside && active instanceof HTMLElement ? active : null;
      focus(paneRef.current);
    } else if (!isPaneOpen && last.isPaneOpen) {
      focusRegion(mainRef.current);
    } else if (last.depth === 2 && depth !== 2) {
      const link = linkRef.current;
      focus(link?.isConnected ? link : paneRef.current);
      linkRef.current = null;
    }
  }, [depth, isPaneOpen, isThreadCovered, mainRef, sideRef, paneRef]);
}
