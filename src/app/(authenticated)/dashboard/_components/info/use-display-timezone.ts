"use client";

import { useSyncExternalStore } from "react";
import moment from "moment-timezone";

const subscribe = () => () => undefined;

/**
 * "UTC" is also the database default for people who never chose a timezone, so
 * once hydrated it gives way to the browser's.
 */
export function useDisplayTimezone(saved: string): string {
  const browser = useSyncExternalStore(
    subscribe,
    () => moment.tz.guess(),
    () => null,
  );
  return saved === "UTC" && browser ? browser : saved;
}
