"use client";

import { useEffect, useState } from "react";
import moment from "moment-timezone";

const MINUTE_MS = 60_000;

/**
 * Starts from the server's time so the first client render matches the HTML,
 * then changes with every minute, together with the clock of the device.
 */
export function useClock(initialNow: number): number {
  const [now, setNow] = useState(initialNow);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const current = moment().valueOf();
      setNow(current);
      clearTimeout(timer);
      timer = setTimeout(tick, MINUTE_MS - (current % MINUTE_MS));
    };
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  return now;
}
