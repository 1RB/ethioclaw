import { z } from "zod";

export const acknowledgeSchema = z.object({
  reaction: z
    .string()
    .optional()
    .describe(
      "One emoji for their message, the one that fits: 👍 understood, ❤️ for thanks, 😂 for a joke. ✅ means done, only after a change succeeded",
    ),
});

export type AcknowledgeInput = z.infer<typeof acknowledgeSchema>;
