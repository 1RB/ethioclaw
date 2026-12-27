import { z } from "zod";

/** The kinds of field that open a calendar or a clock. */
export const calendarKind = z.enum([
  "date",
  "month",
  "week",
  "time",
  "datetime-local",
]);

const label = z.string();

/**
 * What a field of the page offers to choose from. The browser draws it in a window
 * of its own, which no picture of the page shows, so the app shows it instead.
 */
export const pagePicker = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("choice"),
    label,
    /** `value` for the step "pick" is the place of one in this list. */
    options: z.array(z.object({ text: z.string(), isDisabled: z.boolean() })),
    selected: z.number().int(),
  }),
  z.object({
    kind: z.literal("calendar"),
    label,
    type: calendarKind,
    value: z.string(),
    min: z.string(),
    max: z.string(),
  }),
]);
export type PagePicker = z.infer<typeof pagePicker>;
