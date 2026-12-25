/** After a key, a finger or the wheel, this long counts as still busy. */
const BUSY_MS = 700;
/** The page rolls on after a finger let go. A gap this long means it stopped. */
const ROLLING_MS = 150;

let isTouching = false;
let lastAt = -Infinity;

const note = () => {
  lastAt = performance.now();
};

// Scrolling alone isn't the person: the thread also scrolls itself to its end
const handleScroll = () => {
  if (performance.now() - lastAt < ROLLING_MS) note();
};

if (typeof window !== "undefined") {
  const options = { passive: true, capture: true };
  window.addEventListener(
    "pointerdown",
    () => {
      isTouching = true;
      note();
    },
    options,
  );
  for (const type of ["pointerup", "pointercancel", "blur"]) {
    window.addEventListener(
      type,
      () => {
        if (isTouching) note();
        isTouching = false;
      },
      options,
    );
  }
  for (const type of ["keydown", "input", "wheel", "touchmove", "touchend"]) {
    window.addEventListener(type, note, options);
  }
  window.addEventListener("scroll", handleScroll, options);
}

/**
 * Whether the person types, scrolls or touches right now. The cat then keeps
 * still. What they did up to `since` doesn't count.
 */
export function isPersonBusy(since = -Infinity): boolean {
  const isRecent = lastAt > since && performance.now() - lastAt < BUSY_MS;
  return isTouching || isRecent;
}
