import { z } from "zod";
import { ASSISTANT_REACTIONS } from "../../../conversation/thread-message";

export const acknowledgeSchema = z.object({
  reaction: z
    .enum(ASSISTANT_REACTIONS)
    .optional()
    .describe(
      "👍 understood, nothing to add. ✅ done, only after a change succeeded",
    ),
});

export type AcknowledgeInput = z.infer<typeof acknowledgeSchema>;
