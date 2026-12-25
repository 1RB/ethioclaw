"use client";

import { useSyncExternalStore } from "react";
import { LOCAL_KEY_PREFIX } from "../contract";

const KEY = `${LOCAL_KEY_PREFIX}hold-hint`;
const listeners = new Set<() => void>();
/** For browsers that refuse to store anything. */
let isDone = false;

function readIsDone(): boolean {
  if (isDone) return true;
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

/** Takes the hint away for good. Called on the first use of what it explains. */
export function finishHoldHint(): void {
  if (readIsDone()) return;
  isDone = true;
  try {
    localStorage.setItem(KEY, "done");
  } catch {
    // It stays away until the next visit
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useIsHoldHintDone(): boolean {
  return useSyncExternalStore(subscribe, readIsDone, () => true);
}
