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

const knownCardIds = new Set<string>();

/** For requests that were there before the thread was opened, or were shown once. */
export function noteKnownCards(ids: string[]): void {
  ids.forEach((id) => knownCardIds.add(id));
}

/** Whether a request comes in just now. Only then does the cat run in with it. */
export function isNewCard(id: string): boolean {
  return !knownCardIds.has(id);
}

const heldBackIds = new Set<string>();

/** For a request that isn't in the thread until all of its card can be drawn. */
export function holdBackCard(id: string, isHeldBack: boolean): void {
  if (isHeldBack) heldBackIds.add(id);
  else heldBackIds.delete(id);
}

export function isHeldBack(id: string): boolean {
  return heldBackIds.has(id);
}

let cardsStillAt = -Infinity;

/** An answered card closes for this long. */
export function noteCardMove(duration: number): void {
  cardsStillAt = performance.now() + duration;
}

/** A request that comes in meanwhile would turn everything round halfway. */
export async function whenCardsStill(): Promise<void> {
  for (;;) {
    const left = cardsStillAt - performance.now();
    if (left <= 0) return;
    await new Promise((resolve) => setTimeout(resolve, left));
  }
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

/** Long enough for the drawing that follows a tap. */
const ROOM_GLIDE_MS = 100;
let roomGlidesUntil = -Infinity;

/**
 * Call it where a finger is about to change how much room the thread has, so
 * that the rows glide there. Without it they are simply in their new place,
 * which is right for typing.
 */
export function letRoomGlide(): void {
  roomGlidesUntil = performance.now() + ROOM_GLIDE_MS;
}

/** For keys, right after a tap. */
export function keepRoomStill(): void {
  roomGlidesUntil = -Infinity;
}

export function mayRoomGlide(): boolean {
  return performance.now() < roomGlidesUntil;
}

let settle: () => void = () => undefined;

export function setSettle(callback: (() => void) | null): void {
  settle = callback ?? (() => undefined);
}

/** Puts the thread in place now, not only once the browser noticed the change. */
export function settleThread(): void {
  settle();
}

type ShiftListener = (distance: number) => void;
const shiftListeners = new Set<ShiftListener>();

/** Tells how far the rows were moved up, whether or not they glide there. */
export function onRowsShift(listener: ShiftListener): () => void {
  shiftListeners.add(listener);
  return () => shiftListeners.delete(listener);
}

export function tellRowsShift(distance: number): void {
  shiftListeners.forEach((listener) => listener(distance));
}
