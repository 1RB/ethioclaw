"use client";

import { useSyncExternalStore } from "react";
import moment from "moment-timezone";

const subscribe = () => () => undefined;

/** The browser's timezone, or null while rendering on the server. */
export function useDeviceTimezone(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => moment.tz.guess(),
    () => null,
  );
}
