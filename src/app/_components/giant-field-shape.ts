/** The pill, for the field and for the link that stands in for it without JavaScript. */
export const GIANT_FIELD_SIZE = {
  hero: "text-[min(clamp(1.75rem,min(1.1rem+2.4vw,6.4svh),4rem),9.4vw)]",
  end: "text-[min(clamp(1.75rem,0.5rem+5vw,6rem),9.4vw)]",
} as const;

export type GiantFieldPlace = keyof typeof GIANT_FIELD_SIZE;
