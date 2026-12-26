import { z } from "zod";

const ref = z
  .string()
  .regex(/^[a-z0-9]+$/i)
  .describe('The element\'s ref from the page, such as "e12"');

const thought = z
  .string()
  .describe(
    'What this does in one short plain sentence, such as "Send the contact form"',
  );

export const openInput = z.object({
  url: z.string().url().describe("The full address, starting with https://"),
});

export const lookInput = z.object({
  from: z
    .number()
    .int()
    .min(0)
    .optional()
    .describe("Where to go on in a long page: `nextFrom` of the last look"),
});

export const followInput = z.object({ ref });

export const clickInput = z.object({ ref, thought });

export const fillInput = z.object({
  fields: z
    .array(
      z.object({
        ref,
        value: z
          .string()
          .describe(
            'The text, or the option\'s label for a menu. "true" to choose a radio button, "true" or "false" for a checkbox',
          ),
      }),
    )
    .min(1)
    .max(40),
  submitRef: ref
    .optional()
    .describe("The button that sends the form, to press it right after"),
  thought,
});

/**
 * What a click or a form is stored as: with the page and elements as they were
 * when it was asked for, for the card and to check before it runs. `view` names the
 * very document, which a reload replaces.
 */
export const describedClick = clickInput.extend({
  page: z.string(),
  element: z.string(),
  view: z.string(),
});

export const describedFill = fillInput.extend({
  page: z.string(),
  fields: z.array(z.object({ field: z.string(), value: z.string(), ref })),
  submit: z.string().optional(),
  view: z.string(),
});

export type ClickInput = z.infer<typeof clickInput>;
export type FillInput = z.infer<typeof fillInput>;
export type DescribedClick = z.infer<typeof describedClick>;
export type DescribedFill = z.infer<typeof describedFill>;

/** The browser's calls that can wait for approval. */
export const browserCall = z.discriminatedUnion("toolName", [
  z.object({ toolName: z.literal("browser_open"), input: openInput }),
  z.object({ toolName: z.literal("browser_click"), input: describedClick }),
  z.object({ toolName: z.literal("browser_fill"), input: describedFill }),
]);
export type BrowserCall = z.infer<typeof browserCall>;

export const browserResult = z.object({
  output: z.record(z.unknown()),
  /** It may have gone through although it reports no success. */
  isUncertain: z.boolean(),
});
export type BrowserResult = z.infer<typeof browserResult>;
