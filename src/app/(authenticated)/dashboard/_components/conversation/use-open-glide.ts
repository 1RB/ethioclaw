import { useLayoutEffect, useRef } from "react";
import { GLIDE, hasReducedMotion } from "./thread/glide";

const CORNER = "round var(--radius-bubble)";

/**
 * Lets a bubble that starts at the left open or close to its new width when
 * `text` in it changes. It is only cut to size, so nothing in it or around it is
 * laid out again on the way.
 */
export function useOpenGlide<T extends HTMLElement>(text: string) {
  const ref = useRef<T>(null);
  const widthRef = useRef(0);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const before = widthRef.current;
    const width = element.offsetWidth;
    widthRef.current = width;
    if (!before || before === width || hasReducedMotion()) return;

    // There has to be something to cut from until it is as narrow as it gets
    if (width < before) element.style.width = `${before}px`;
    const wide = Math.max(before, width);
    const cut = (to: number) => `inset(0 ${wide - to}px 0 0 ${CORNER})`;
    const opening = element.animate(
      { clipPath: [cut(before), cut(width)] },
      GLIDE,
    );
    const settle = () => (element.style.width = "");
    opening.onfinish = settle;
    return () => {
      const { currentTime } = opening;
      if (opening.playState === "running" && typeof currentTime === "number") {
        // The next one goes on from about where this one is
        const { progress } = opening.effect?.getComputedTiming() ?? {};
        widthRef.current = before + (width - before) * (progress ?? 1);
      }
      opening.cancel();
      settle();
    };
  }, [text]);

  return ref;
}
