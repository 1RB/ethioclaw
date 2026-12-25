"use client";

import { useEffect, type RefObject } from "react";
import { isPersonBusy } from "./person-activity";

const SOONEST_MS = 9_000;
const LATEST_MS = 16_000;
/** The lids need 70 to close. They rest there for a frame, as real ones do. */
const SHUT_MS = 85;

/** One blink now and then, only where it is seen and while nobody is busy. */
export function useBlink(ref: RefObject<Element | null>, isOn: boolean): void {
  useEffect(() => {
    const element = ref.current;
    if (!element || !isOn) return;
    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isSeen = false;

    const open = () => {
      element.removeAttribute("data-blink");
      plan();
    };
    const blink = () => {
      if (isPersonBusy()) return plan();
      element.setAttribute("data-blink", "");
      timer = setTimeout(open, SHUT_MS);
    };
    // Out of sight there is no timer at all
    const plan = () => {
      clearTimeout(timer);
      element.removeAttribute("data-blink");
      if (!isSeen || document.hidden || isStill.matches) return;
      const wait = SOONEST_MS + Math.random() * (LATEST_MS - SOONEST_MS);
      timer = setTimeout(blink, wait);
    };

    const observer = new IntersectionObserver(([entry]) => {
      isSeen = entry?.isIntersecting ?? false;
      plan();
    });
    observer.observe(element);
    document.addEventListener("visibilitychange", plan);
    isStill.addEventListener("change", plan);
    return () => {
      clearTimeout(timer);
      element.removeAttribute("data-blink");
      observer.disconnect();
      document.removeEventListener("visibilitychange", plan);
      isStill.removeEventListener("change", plan);
    };
  }, [ref, isOn]);
}
