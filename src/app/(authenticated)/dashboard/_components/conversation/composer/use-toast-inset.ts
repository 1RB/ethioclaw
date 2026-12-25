"use client";

import { useEffect, type RefObject } from "react";
import { setToastInset } from "~/components/core/toast-layer";

/**
 * Keeps toasts above the composer. An element around it with
 * `data-composer-dock`, such as one that also holds the waiting bar, counts too.
 */
export function useToastInset(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const composer = ref.current;
    if (!composer) return;
    const dock =
      composer.closest<HTMLElement>("[data-composer-dock]") ?? composer;
    const update = () => {
      const { top } = dock.getBoundingClientRect();
      setToastInset(Math.max(0, Math.round(window.innerHeight - top)));
    };
    const observer = new ResizeObserver(update);
    observer.observe(dock);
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
