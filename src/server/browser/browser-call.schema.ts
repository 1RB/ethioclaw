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

export const clickInput = z.object({
  ref,
  thought,
  isDouble: z.boolean().optional().describe("Click twice"),
  sayOk: z
    .boolean()
    .optional()
    .describe(
      "Answer OK to the question that this press asked before. It got a Cancel then, see `dialogs`",
    ),
});

const x = z
  .number()
  .int()
  .min(0)
  .max(1279)
  .describe("From the left, 0 to 1279");
const y = z.number().int().min(0).max(899).describe("From the top, 0 to 899");

export const clickAtInput = z.object({
  x,
  y,
  kind: z
    .enum(["double", "right"])
    .optional()
    .describe("For another click than a plain one"),
  thought,
});

export const dragInput = z.object({
  x,
  y,
  toX: x,
  toY: y,
  thought,
});

/** Longer texts go in at once, without a key for each letter. */
export const MAX_TYPED_KEYS = 400;

export const typeInput = z.object({
  text: z
    .string()
    .min(1)
    .max(5_000)
    // Both are Enter on a keyboard, and only one of them is looked for.
    .transform((text) => text.replace(/\r\n?/g, "\n"))
    .refine(
      (text) => !/[^\P{Cc}\t\n]/u.test(text),
      "It has control characters",
    ),
  x: x.optional(),
  y: y.optional().describe("With `x`: click there first"),
  pressEnter: z.boolean().optional().describe("Press Enter after it"),
  thought,
});

export const keyInput = z.object({
  key: z
    .string()
    .regex(
      /^((Control|Shift|Alt|Meta)\+)*([A-Za-z0-9]|F\d{1,2}|[A-Z][A-Za-z]+|[^\w\s])$/,
    )
    .describe(
      'Such as "Enter", "Escape", "ArrowDown", "PageDown" or "Control+a"',
    ),
  times: z.number().int().min(1).max(30).optional(),
  thought,
});

export const uploadInput = z.object({
  ref: ref.describe("The file field, or the button that asks for a file"),
  fileId: z.string().min(1).describe("A stored file"),
  thought,
});

export const screenshotInput = z.object({
  send: z
    .boolean()
    .optional()
    .describe(
      "Also send it to the user as a picture, when they want to see it",
    ),
  isWhole: z
    .boolean()
    .optional()
    .describe(
      "The whole page from top to bottom, not only what is on the screen",
    ),
});

export const scrollInput = z.object({
  direction: z.enum(["down", "up", "left", "right"]),
  screens: z
    .number()
    .min(0.1)
    .max(10)
    .optional()
    .describe("How far, in screens. 0.8 if left out"),
  x: x.optional(),
  y: y
    .optional()
    .describe("With `x`: what lies there, for a list that scrolls by itself"),
});

export const hoverInput = z.object({
  ref: ref.optional(),
  x: x.optional(),
  y: y.optional().describe("With `x`, instead of `ref`"),
});

export const historyInput = z.object({ to: z.enum(["back", "forward"]) });

export const tabsInput = z.object({
  show: z.number().int().min(1).optional().describe("Go to this tab"),
  close: z.number().int().min(1).optional().describe("Close this tab"),
});

export const handOverInput = z.object({
  reason: z
    .string()
    .max(200)
    .describe(
      'What the user has to do there, as one short request to them, such as "Tick the box that says you are not a robot"',
    ),
});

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
        makePassword: z
          .object({
            length: z.number().int().min(8).max(64).optional(),
            symbols: z
              .boolean()
              .optional()
              .describe("False if the site refuses them"),
          })
          .optional()
          .describe(
            "Instead of `value`, only for signing the user up: the app makes a strong password, types it and saves it for them. You never see it. Set it on both fields if the form wants it twice",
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
  /** Who sent the code that the assistant found for it, for the user to compare. */
  codeFrom: z.string().optional(),
  /** For a picker of the same kind, whose values are what the site expects. */
  picker: z
    .enum(["date", "month", "week", "time", "datetime-local"])
    .optional()
    .catch(undefined),
  /** Of a menu. */
  options: z.array(z.string()).optional(),
  /** The app makes it up, so nobody types it. */
  made: z.object({ length: z.number(), symbols: z.boolean() }).optional(),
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
  /** The question it answers with OK, as the page asked it before. */
  confirms: z.string().optional(),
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

/** How far the page was scrolled, since a place on the screen means nothing without. */
const scroll = z.object({ x: z.number(), y: z.number() });
const onPage = { page: z.string(), view: z.string() };

export const describedClickAt = clickAtInput.extend({
  ...onPage,
  element: z.string(),
  scroll,
});

export const describedDrag = dragInput.extend({
  ...onPage,
  element: z.string(),
  onto: z.string(),
  scroll,
});

export const describedType = typeInput.extend({
  ...onPage,
  /** What it goes into. */
  element: z.string(),
  scroll,
});

export const describedKey = keyInput.extend({
  ...onPage,
  element: z.string(),
});

export const describedUpload = uploadInput.extend({
  ...onPage,
  element: z.string(),
  fileName: z.string(),
});

export type ClickAtInput = z.infer<typeof clickAtInput>;
export type DragInput = z.infer<typeof dragInput>;
export type TypeInput = z.infer<typeof typeInput>;
export type KeyInput = z.infer<typeof keyInput>;
export type UploadInput = z.infer<typeof uploadInput>;
export type ScreenshotInput = z.infer<typeof screenshotInput>;
export type ScrollInput = z.infer<typeof scrollInput>;
export type HoverInput = z.infer<typeof hoverInput>;
export type HistoryInput = z.infer<typeof historyInput>;
export type TabsInput = z.infer<typeof tabsInput>;
export type HandOverInput = z.infer<typeof handOverInput>;
export type DescribedClickAt = z.infer<typeof describedClickAt>;
export type DescribedDrag = z.infer<typeof describedDrag>;
export type DescribedType = z.infer<typeof describedType>;
export type DescribedKey = z.infer<typeof describedKey>;
export type DescribedUpload = z.infer<typeof describedUpload>;
export type ClickInput = z.infer<typeof clickInput>;
export type FillInput = z.infer<typeof fillInput>;
export type DescribedClick = z.infer<typeof describedClick>;
export type DescribedFill = z.infer<typeof describedFill>;

/** The browser's calls that can wait for approval. */
export const browserCall = z.discriminatedUnion("toolName", [
  z.object({ toolName: z.literal("browser_open"), input: openInput }),
  z.object({ toolName: z.literal("browser_click"), input: describedClick }),
  z.object({ toolName: z.literal("browser_fill"), input: describedFill }),
  z.object({
    toolName: z.literal("browser_click_at"),
    input: describedClickAt,
  }),
  z.object({ toolName: z.literal("browser_drag"), input: describedDrag }),
  z.object({ toolName: z.literal("browser_type"), input: describedType }),
  z.object({ toolName: z.literal("browser_key"), input: describedKey }),
  z.object({ toolName: z.literal("browser_upload"), input: describedUpload }),
]);
export type BrowserCall = z.infer<typeof browserCall>;

export const browserResult = z.object({
  output: z.record(z.unknown()),
  /** It may have gone through although it reports no success. */
  isUncertain: z.boolean(),
});
export type BrowserResult = z.infer<typeof browserResult>;
