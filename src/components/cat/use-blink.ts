"use client";

import { useEffect, type RefObject } from "react";
import type { CatEngine } from "./cat-engine";
import { BLINK } from "./cat-moves";
import { isPersonBusy } from "./person-activity";

const SOONEST_MS = 8_000;
const LATEST_MS = 15_000;

/** One blink now and then, only where it is seen and while nobody is busy. */
export function useBlink(
  rootRef: RefObject<HTMLElement | null>,
  engineRef: RefObject<CatEngine | null>,
  isOn: boolean,
): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !isOn) return;
    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isSeen = false;

    const blink = () => {
      const engine = engineRef.current;
      if (engine && !engine.isMoving() && !isPersonBusy()) engine.go(BLINK);
      plan();
    };
    // Out of sight there is no timer at all
    const plan = () => {
      clearTimeout(timer);
      if (!isSeen || document.hidden || isStill.matches) return;
      const wait = SOONEST_MS + Math.random() * (LATEST_MS - SOONEST_MS);
      timer = setTimeout(blink, wait);
    };

    const observer = new IntersectionObserver(([entry]) => {
      isSeen = entry?.isIntersecting ?? false;
      plan();
    });
    observer.observe(root);
    document.addEventListener("visibilitychange", plan);
    isStill.addEventListener("change", plan);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", plan);
      isStill.removeEventListener("change", plan);
    };
  }, [rootRef, engineRef, isOn]);
}
