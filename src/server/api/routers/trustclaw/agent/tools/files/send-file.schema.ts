import { z } from "zod";

export const sendFileInput = z.object({
  fileId: z.string().optional().describe("A stored file"),
  url: z
    .string()
    .url()
    .optional()
    .describe(
      "Instead: the https address of the file itself, not of a page about it",
    ),
  name: z.string().max(200).optional().describe("Another file name for it"),
  onlySave: z
    .boolean()
    .optional()
    .describe(
      "With `url`: keep it without showing it, to read it or attach it to something",
    ),
});
export type SendFileInput = z.infer<typeof sendFileInput>;
