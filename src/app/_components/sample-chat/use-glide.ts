"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

/**
 * Keeps the end of the thread in view. What was there glides to its new place,
 * from wherever it is at that moment, so a second message can interrupt the first.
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

    const { transform } = getComputedStyle(list);
    const from =
      transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
    // The scroller is reversed, so 0 is its end.
    scroller.scrollTop = 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    list.style.transition = "none";
    list.style.transform = `translateY(${from + grown}px)`;
    list.getBoundingClientRect();
    list.style.transition = "transform 410ms var(--spring-ui)";
    list.style.transform = "translateY(0)";
  });
}
