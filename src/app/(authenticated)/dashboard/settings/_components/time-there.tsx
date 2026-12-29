"use client";

import { useSyncExternalStore } from "react";
import moment from "moment-timezone";

const CHECK_MS = 5_000;

// Often, since one timeout for the next minute would be late after sleep.
const subscribe = (onChange: () => void) => {
  const interval = setInterval(onChange, CHECK_MS);
  return () => clearInterval(interval);
};
const getMinute = () => moment().startOf("minute").valueOf();

interface TimeThereProps {
  id: string;
  timezone: string;
}

/** What time it is in a time zone, to see at once if it is the right one. */
export function TimeThere({ id, timezone }: TimeThereProps) {
  const minute = useSyncExternalStore(subscribe, getMinute, () => null);

  return (
    <p id={id} className="text-muted-foreground text-detail mt-2 min-h-4.5">
      {minute !== null &&
        `It's ${moment.tz(minute, timezone).format("h:mm A")} there now.`}
    </p>
  );
}
