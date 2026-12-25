"use client";

import { useEffect, useState, type RefObject } from "react";
import type { CardCatState } from "./card-cat";
import { isPersonBusy } from "./person-activity";

/** All of it, with the paws. Afterwards its slow timings no longer apply. */
const ARRIVAL_MS = 540;
const HURRY = 3;

export type Arrival = "rise" | "fade" | undefined;

const getArrival = (since?: number): Arrival =>
  isPersonBusy(since) ? "fade" : "rise";

/**
 * How the cat comes up, for as long as it does. If someone types, scrolls or
 * touches when it should start, it is simply there. If they begin while it comes
 * up, it hurries.
 */
export function useArrival(
  ref: RefObject<HTMLElement | null>,
  state: CardCatState,
  hasEntrance: boolean,
): Arrival {
  const [arrival, setArrival] = useState<Arrival>(() =>
    hasEntrance && state === "waiting" ? getArrival() : undefined,
  );
  const [last, setLast] = useState(() => ({ state, at: performance.now() }));
  if (state !== last.state) {
    setLast({ state, at: performance.now() });
    // The press that sent it here from another card isn't somebody being busy
    const comes = last.state === "hidden" && state === "waiting";
    setArrival(comes ? getArrival(last.at) : undefined);
  }

  useEffect(() => {
    if (!arrival) return;
    const hurry = () => {
      for (const animation of ref.current?.getAnimations({ subtree: true }) ??
        []) {
        animation.updatePlaybackRate(HURRY);
      }
      // What runs keeps running. What comes next has its usual timing.
      setArrival(undefined);
    };
    const types = ["pointerdown", "keydown", "wheel", "touchmove"];
    const options = { passive: true, capture: true };
    for (const type of types) window.addEventListener(type, hurry, options);
    const timer = setTimeout(() => setArrival(undefined), ARRIVAL_MS);
    return () => {
      clearTimeout(timer);
      for (const type of types) {
        window.removeEventListener(type, hurry, options);
      }
    };
  }, [arrival, ref]);

  return arrival;
}
