"use client";

import { useEffect, type RefObject } from "react";
import { findBubble } from "../actions/bubble-element";
import { threadSignals } from "../store/thread-signals";
import type { ScrollKeeper } from "./scroll-keeper";

const HIGHLIGHT_MS = 1_200;
/** The rows of a message that was just loaded need a moment to appear. */
const MAX_FRAMES = 20;

/** Goes where `jumpTo` asks, and lights up what it was about. */
export function useJumps(
  keeperRef: RefObject<ScrollKeeper | null>,
  isReady: boolean,
): void {
  useEffect(() => {
    if (!isReady) return;
    let frame = 0;
    let highlight: ReturnType<typeof setTimeout> | undefined;
    let lit: HTMLElement | null = null;

    const endHighlight = () => {
      clearTimeout(highlight);
      lit?.removeAttribute("data-highlighted");
    };
    const go = (left: number) => {
      const { jump } = threadSignals.getState();
      if (!jump) return;
      const bubble = findBubble(jump.target);
      if (!bubble) {
        if (left > 0) frame = requestAnimationFrame(() => go(left - 1));
        else threadSignals.setState({ jump: null });
        return;
      }
      threadSignals.setState({ jump: null });
      keeperRef.current?.toElement(bubble, "center");
      endHighlight();
      lit = bubble;
      bubble.setAttribute("data-highlighted", "");
      highlight = setTimeout(endHighlight, HIGHLIGHT_MS);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      go(MAX_FRAMES);
    };

    start();
    const unsubscribe = threadSignals.subscribe(({ jump }) => {
      if (jump) start();
    });
    return () => {
      unsubscribe();
      cancelAnimationFrame(frame);
      endHighlight();
    };
  }, [isReady, keeperRef]);
}
