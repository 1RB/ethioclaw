import { z } from "zod";
import { sheet } from "~/server/files/making/sheet.schema";

export const createFileInput = z.object({
  name: z
    .string()
    .min(3)
    .max(120)
    .describe("With its ending, which decides the type, such as Budget.xlsx"),
  text: z
    .string()
    .optional()
    .describe(
      "What is in it. Markdown for docx, a whole HTML page for pdf, and exactly what is saved for everything else",
    ),
  sheets: z
    .array(sheet)
    .min(1)
    .max(20)
    .optional()
    .describe("For xlsx only, instead of text"),
});
export type CreateFileInput = z.infer<typeof createFileInput>;
