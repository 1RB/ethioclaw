import { z } from "zod";

export const stopInput = z.object({
  /** Null while the run is getting ready and has no reply yet. */
  replyId: z.string().min(1).nullable(),
});
export type StopInput = z.infer<typeof stopInput>;

export const stopOutput = z.object({
  /** False if that reply had already ended. */
  requested: z.boolean(),
});
export type StopOutput = z.infer<typeof stopOutput>;
