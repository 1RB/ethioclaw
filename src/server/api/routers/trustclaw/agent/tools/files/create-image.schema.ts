import { z } from "zod";

export const createImageInput = z.object({
  prompt: z
    .string()
    .min(3)
    .max(2_000)
    .describe(
      "In English: what is in the picture, its style, light and colours. It draws words badly",
    ),
  name: z.string().min(1).max(80).describe("A few words for its file name"),
});
export type CreateImageInput = z.infer<typeof createImageInput>;
