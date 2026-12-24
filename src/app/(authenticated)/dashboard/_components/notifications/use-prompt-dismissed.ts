"use client";

import { useSyncExternalStore } from "react";
import { LOCAL_KEY_PREFIX } from "../conversation/contract";

const KEY = `${LOCAL_KEY_PREFIX}notify-prompt-dismissed`;
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function isDismissed(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

function dismiss() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // Without storage it comes back with the next visit
  }
  listeners.forEach((listener) => listener());
}

/** True on the server, so the offer never flashes up. */
export function usePromptDismissed() {
  const dismissed = useSyncExternalStore(subscribe, isDismissed, () => true);
  return { isDismissed: dismissed, dismiss };
}
