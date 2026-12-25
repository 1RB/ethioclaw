"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { glide } from "~/app/(authenticated)/dashboard/_components/conversation/thread/glide";

/**
 * Keeps the end of the thread in view. What was there glides to its new place on
 * the app's clock, and a second message can come in the middle of the first.
 */
export function useGlide(
  scrollerRef: RefObject<HTMLElement | null>,
  listRef: RefObject<HTMLElement | null>,
) {
  const heightRef = useRef<number | null>(null);

  // After every render: only a change in height does anything.
  useLayoutEffect(() => {
    const [scroller, list] = [scrollerRef.current, listRef.current];
    if (!scroller || !list) return;
    const height = list.offsetHeight;
    const grown = heightRef.current === null ? 0 : height - heightRef.current;
    heightRef.current = height;
    if (grown === 0) return;
    // The scroller is reversed, so 0 is its end.
    scroller.scrollTop = 0;
    glide(list, grown);
  });
}
