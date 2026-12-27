import { z } from "zod";

export const reactSchema = z.object({
  emoji: z
    .string()
    .nullable()
    .describe("One emoji, such as ❤️ 😂 🎉 👀. null takes your reaction back"),
  message: z
    .string()
    .optional()
    .describe(
      "Some exact words of the message of theirs you mean. Leave it out for their newest one",
    ),
});

export type ReactInput = z.infer<typeof reactSchema>;
