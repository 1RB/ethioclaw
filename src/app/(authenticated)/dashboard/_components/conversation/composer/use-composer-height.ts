"use client";

import { useLayoutEffect, type RefObject } from "react";
import { setToastInset } from "~/components/core/toast-layer";

/**
 * Keeps toasts above the composer, and tells the thread beneath how much of it
 * is covered, before that is painted.
 */
export function useComposerHeight(ref: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const composer = ref.current;
    if (!composer) return;
    const update = () => {
      composer.parentElement?.style.setProperty(
        "--composer",
        `${composer.offsetHeight}px`,
      );
      const { top } = composer.getBoundingClientRect();
      setToastInset(Math.max(0, Math.round(window.innerHeight - top)));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(composer);
    const view = window.visualViewport;
    view?.addEventListener("resize", update);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      view?.removeEventListener("resize", update);
      window.removeEventListener("resize", update);
      setToastInset(null);
    };
  }, [ref]);
}
