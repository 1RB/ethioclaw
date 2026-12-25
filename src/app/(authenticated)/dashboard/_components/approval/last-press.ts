/** A phone can take this long from the finger letting go to the click. */
const CLICK_MS = 500;

/** The last finger or mouse button that went down, and when it let go. */
let downAt = -Infinity;
let upAt = -Infinity;

if (typeof window !== "undefined") {
  const options = { passive: true, capture: true };
  // For the whole page: the finger can be down before the button exists
  window.addEventListener(
    "pointerdown",
    ({ timeStamp }) => {
      downAt = timeStamp;
      upAt = Infinity;
    },
    options,
  );
  for (const type of ["pointerup", "pointercancel"]) {
    window.addEventListener(type, () => (upAt = performance.now()), options);
  }
}

/** When the press behind a click began. Null if it came from a key or a screen reader. */
export function getPressStart({ detail }: MouseEvent): number | null {
  const isFromPress = detail > 0 && performance.now() - upAt < CLICK_MS;
  return isFromPress ? downAt : null;
}
