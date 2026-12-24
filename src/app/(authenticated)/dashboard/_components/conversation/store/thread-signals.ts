import { createStore } from "zustand/vanilla";
import type { BubbleTarget } from "../contract";

interface ThreadSignals {
  /** Where to scroll. A new object each time, so the same place works twice. */
  jump: { target: BubbleTarget } | null;
}

/** What the store asks of the thread on screen. */
export const threadSignals = createStore<ThreadSignals>(() => ({ jump: null }));

const freshIds = new Set<string>();

/** Marks a message that arrives while the thread is open. Only these move in. */
export function markFresh(id: string): void {
  freshIds.add(id);
}

export function isFresh(id: string): boolean {
  return freshIds.has(id);
}

let waitForStillness: () => Promise<void> = () => Promise.resolve();

/**
 * Older messages are added while nothing scrolls, since moving the position by
 * hand would stop a flick.
 */
export function setStillness(wait: (() => Promise<void>) | null): void {
  waitForStillness = wait ?? (() => Promise.resolve());
}

export function whenStill(): Promise<void> {
  return waitForStillness();
}
