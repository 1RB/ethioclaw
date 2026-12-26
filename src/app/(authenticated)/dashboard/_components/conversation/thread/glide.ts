/** What a finger sets off moves on this one clock: the rows, the field and a sent bubble. */
export const GLIDE = {
  duration: 280,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
};

/** Less than this isn't seen as a move. */
const MIN_GLIDE = 4;

export function hasReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Lets something that is in its new place already start from `distance` below
 * it, or beside it. Added to the glides that still run, so they flow into each other.
 */
export function glide(
  element: Element,
  distance: number,
  axis: "x" | "y" = "y",
): void {
  if (Math.abs(distance) < MIN_GLIDE || hasReducedMotion()) return;
  element.animate(
    {
      transform:
        axis === "x"
          ? [`translateX(${distance}px)`, "translateX(0)"]
          : [`translateY(${distance}px)`, "translateY(0)"],
    },
    { ...GLIDE, composite: "add" },
  );
}
