import { useLayoutEffect, useRef } from "react";

const GLIDE_MS = 260;

/** Lets an element glide to its new width when `text` in it changes. */
export function useWidthGlide<T extends HTMLElement>(text: string) {
  const ref = useRef<T>(null);
  const widthRef = useRef(0);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const before = widthRef.current;
    const width = element.offsetWidth;
    widthRef.current = width;
    if (!before || before === width) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const glide = element.animate(
      { width: [`${before}px`, `${width}px`] },
      { duration: GLIDE_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    return () => {
      // The next one goes on from where this one is
      if (glide.playState === "running") widthRef.current = element.offsetWidth;
      glide.cancel();
    };
  }, [text]);

  return ref;
}
