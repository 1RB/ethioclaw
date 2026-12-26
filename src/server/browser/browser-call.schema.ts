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
          .optional()
          .describe(
            'The text, or the option\'s label for a menu. "true" to choose a radio button, "true" or "false" for a checkbox. Leave it out for a password, a card, a code or anything else only the user should see: they type it privately',
          ),
      }),
    )
    .min(1)
    .max(40),
  submitRef: ref
    .optional()
    .describe("The button that sends the form, to press it right after"),
  thought: z
    .string()
    .describe(
      'Why this is needed, in one short plain sentence the user reads first, such as "Sign in to see your latest bill"',
    ),
});

/** What the user types on the card, or saved before. The model never gets it. */
export const privateField = z.object({
  /** Only "password" is ever filled in from a saved login. */
  kind: z.enum(["password", "new-password", "other"]),
  /** The site that gets it, as the browser knows it. */
  origin: z.string(),
  /** The site of the page around it, if the field is in a frame of another one. */
  within: z.string().optional(),
  /** For the phone's keyboard, such as "one-time-code" or "cc-number". */
  autofill: z.string().optional(),
  /** For a picker of the same kind, whose values are what the site expects. */
  picker: z
    .enum(["date", "month", "week", "time", "datetime-local"])
    .optional()
    .catch(undefined),
  /** Of a menu. */
  options: z.array(z.string()).optional(),
});
export type PrivateField = z.infer<typeof privateField>;

/** A value for a private field, by its place in the form. It is never stored. */
export const typedSecret = z.object({
  field: z.number().int().min(0).max(39),
  value: z.string().min(1).max(1_000),
});
export type TypedSecret = z.infer<typeof typedSecret>;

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
  fields: z.array(
    z.object({
      field: z.string(),
      /** Empty for a private field. */
      value: z.string(),
      ref,
      private: privateField.optional(),
    }),
  ),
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
