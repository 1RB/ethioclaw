import { z } from "zod";

export const readFileInput = z.object({
  fileId: z.string().describe("From the note of the file or list_files"),
  from: z
    .number()
    .int()
    .min(0)
    .optional()
    .describe("Where to go on in a long one: `nextFrom` of the last part"),
  entry: z
    .string()
    .optional()
    .describe("A file in an archive, as the archive's list names it"),
});
export type ReadFileInput = z.infer<typeof readFileInput>;
