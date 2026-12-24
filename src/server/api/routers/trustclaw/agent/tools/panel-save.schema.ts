import { z } from "zod";

const shortText = z.string().min(1).max(200);
const httpUrl = z
  .string()
  .url()
  .max(2000)
  .refine((url) => /^https?:\/\//i.test(url), "Only http(s) links");

export const panelBlock = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("stats"),
    items: z
      .array(
        z.object({
          label: shortText,
          value: shortText,
          note: z.string().max(200).optional(),
        }),
      )
      .min(1)
      .max(6),
  }),
  z.object({
    type: z.literal("list"),
    items: z
      .array(
        z.object({
          title: shortText,
          detail: z.string().max(400).optional(),
          url: httpUrl.optional(),
        }),
      )
      .min(1)
      .max(20),
  }),
  z.object({
    type: z.literal("checklist"),
    items: z
      .array(z.object({ text: shortText, done: z.boolean() }))
      .min(1)
      .max(40),
  }),
  z.object({
    type: z.literal("bars"),
    unit: z.string().max(12).optional(),
    items: z
      .array(z.object({ label: shortText, value: z.number().nonnegative() }))
      .min(1)
      .max(14),
  }),
  z.object({
    type: z.literal("progress"),
    label: shortText,
    value: z.number().nonnegative(),
    max: z.number().positive(),
  }),
  z.object({
    type: z.literal("table"),
    columns: z.array(z.string().max(60)).min(1).max(6),
    rows: z.array(z.array(z.string().max(200)).max(6)).max(30),
  }),
  z.object({
    type: z.literal("text"),
    markdown: z.string().min(1).max(4000),
  }),
]);

export const panelBlocks = z.array(panelBlock).min(1).max(8);

export type PanelBlock = z.infer<typeof panelBlock>;

export const panelSaveSchema = z.object({
  key: z
    .string()
    .regex(/^[a-z0-9-]{1,60}$/)
    .describe("Stable kebab-case id. Reuse it to update an existing panel."),
  title: z.string().min(1).max(80),
  emoji: z.string().max(8).optional(),
  blocks: panelBlocks,
  refreshPrompt: z
    .string()
    .max(1000)
    .optional()
    .describe("Instruction that rebuilds this panel with fresh data"),
});

export type PanelSaveInput = z.infer<typeof panelSaveSchema>;
