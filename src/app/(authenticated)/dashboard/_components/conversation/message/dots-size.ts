/** A reply that comes in later than this after the dots didn't replace them. */
const FRESH_MS = 100;

let last = { width: 0, height: 0, at: -Infinity };

/** The working bubble notes its size for the bubble that takes its place. */
export function noteDots(element: HTMLElement): void {
  last = {
    width: element.offsetWidth,
    height: element.offsetHeight,
    at: performance.now(),
  };
}

export function noteDotsGone(): void {
  last = { ...last, at: performance.now() };
}

export function takeDots(): { width: number; height: number } | null {
  const isFresh = performance.now() - last.at < FRESH_MS;
  return isFresh && last.width > 0 ? last : null;
}
