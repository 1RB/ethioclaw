"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import type { ScreenDepth } from "./screens";

interface ScreenFocusOptions {
  depth: ScreenDepth;
  isThreadCovered: boolean;
  /** Around Info and the pages. */
  sideRef: RefObject<HTMLElement | null>;
  /** Info or the page, whichever shows. */
  paneRef: RefObject<HTMLElement | null>;
}

const focus = (element: HTMLElement | null) =>
  element?.focus({ preventScroll: true });

/**
 * Keeps the focus with the screen that shows: it follows a link into the page it
 * opens and goes back to that link. While it is somewhere else, such as in the
 * sidebar, it stays there.
 */
export function useScreenFocus({
  depth,
  isThreadCovered,
  sideRef,
  paneRef,
}: ScreenFocusOptions): void {
  const linkRef = useRef<HTMLElement | null>(null);
  const lastRef = useRef({ depth, isThreadCovered });

  useLayoutEffect(() => {
    const last = lastRef.current;
    lastRef.current = { depth, isThreadCovered };
    // AppShell takes the focus along when the thread is covered, and back
    if (isThreadCovered !== last.isThreadCovered) return;

    const active = document.activeElement;
    const isInside = sideRef.current?.contains(active) ?? false;
    const isLost = depth !== last.depth && active === document.body;
    if (!isInside && !isLost) return;

    if (depth === 2 && last.depth !== 2) {
      linkRef.current =
        isInside && active instanceof HTMLElement ? active : null;
      focus(paneRef.current);
    } else if (last.depth === 2 && depth !== 2) {
      const link = linkRef.current;
      focus(link?.isConnected ? link : paneRef.current);
      linkRef.current = null;
    }
  }, [depth, isThreadCovered, sideRef, paneRef]);
}
