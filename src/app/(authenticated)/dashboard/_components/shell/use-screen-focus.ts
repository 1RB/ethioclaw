"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import type { ScreenDepth } from "./screens";

interface ScreenFocusOptions {
  depth: ScreenDepth;
  isOpen: boolean;
  /** Settings on wide screens, where the list stays and keeps the focus. */
  isWindow: boolean;
  /** Around the doors and the pages. */
  sideRef: RefObject<HTMLElement | null>;
  /** The door or the page, whichever shows. */
  paneRef: RefObject<HTMLElement | null>;
}

const focus = (element: HTMLElement | null) =>
  element?.focus({ preventScroll: true });

/**
 * Keeps the focus with the screen that shows: it follows a link into the page it
 * opens and goes back to that link. While it is somewhere else, such as in the
 * message field, it stays there.
 */
export function useScreenFocus({
  depth,
  isOpen,
  isWindow,
  sideRef,
  paneRef,
}: ScreenFocusOptions): void {
  const linkRef = useRef<HTMLElement | null>(null);
  const lastRef = useRef({ depth, isOpen, isWindow });

  useLayoutEffect(() => {
    const last = lastRef.current;
    lastRef.current = { depth, isOpen, isWindow };
    // AppShell takes the focus along as the first one opens, and back
    if (isOpen !== last.isOpen) return;
    if (isWindow) {
      // It opened in place of Today, whose button is under it now
      if (isOpen && !last.isWindow) focus(paneRef.current);
      return;
    }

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
  }, [depth, isOpen, isWindow, sideRef, paneRef]);
}
