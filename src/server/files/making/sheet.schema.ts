import { z } from "zod";

export const sheetCell = z.union([
  z.string().max(32_000),
  z.number(),
  z.boolean(),
  z.null(),
  z.object({
    formula: z
      .string()
      .min(1)
      .max(1_000)
      .describe("Such as SUM(B2:B9), without the = in front"),
  }),
]);
export type SheetCell = z.infer<typeof sheetCell>;

export const sheet = z.object({
  name: z.string().min(1).max(100).describe("What its tab says"),
  rows: z
    .array(z.array(sheetCell).max(200))
    .max(20_000)
    .describe(
      "The first row has the names of the columns. Give numbers as numbers and dates as 2026-01-31.",
    ),
});
export type Sheet = z.infer<typeof sheet>;
