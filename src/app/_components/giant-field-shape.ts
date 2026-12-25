/** The pill, for the field and for the link that stands in for it without JavaScript. */
export const GIANT_FIELD_SIZE = {
  hero: "text-[min(clamp(1.75rem,1.25rem+1.4vw,2.75rem),9.4vw)]",
  end: "text-[min(clamp(1.75rem,0.5rem+5vw,6rem),9.4vw)]",
} as const;

export type GiantFieldPlace = keyof typeof GIANT_FIELD_SIZE;
