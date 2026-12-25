import { z } from "zod";

export const pushTargetOutput = z.object({
  /** The message the newest notice is about. Null opens the thread at its end. */
  messageId: z.string().nullable(),
});
export type PushTargetOutput = z.infer<typeof pushTargetOutput>;
