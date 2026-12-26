"use client";

import { useEffect, useState } from "react";
import moment from "moment-timezone";

const TICK_MS = 60_000;

/**
 * Starts from the server's time so the first client render matches the HTML,
 * then keeps itself current.
 */
export function useClock(initialNow: number): number {
  const [now, setNow] = useState(initialNow);

  useEffect(() => {
    const tick = () => setNow(moment().valueOf());
    tick();
    const interval = setInterval(tick, TICK_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  return now;
}
