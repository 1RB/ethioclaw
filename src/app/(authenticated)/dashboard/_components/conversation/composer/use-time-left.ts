import { useEffect, useState } from "react";
import moment from "moment";

const TICK_MS = 1_000;

/** How long until `end`, by the second. Never less than nothing. */
export function useTimeLeft(end: Date): moment.Duration {
  const [now, setNow] = useState(() => moment().valueOf());

  useEffect(() => {
    const tick = () => setNow(moment().valueOf());
    const interval = setInterval(tick, TICK_MS);
    // Phones stop the clock of a page that nobody sees
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  return moment.duration(Math.max(0, moment(end).diff(now)));
}
