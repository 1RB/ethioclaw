/** Pixels in one unit of the drawing: the body in the thread is 28 px tall. */
export const UNIT = 0.28;
export const BODY_HEIGHT = 28;
/** The body and what the ears need above it. */
export const CAT_HEIGHT = 42;

/**
 * A length in the drawing. It grows with the size of text someone chose, and all
 * of the cat with it: `--cat-px` is one pixel at the usual size.
 */
export const catPx = (px: number) =>
  `calc(${Math.round(px * 1000) / 1000} * var(--cat-px))`;
