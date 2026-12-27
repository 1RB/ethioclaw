/**
 * The field, and the link that stands in for it without JavaScript. Everything in
 * it is in em. Calm where the page begins, large where it ends.
 */
export const GIANT_FIELD_SIZE = {
  hero: "text-[1.1875rem]",
  end: "text-[min(clamp(1.75rem,0.5rem+5vw,6rem),9.4vw)]",
} as const;

export type GiantFieldPlace = keyof typeof GIANT_FIELD_SIZE;
