import { z } from "zod";

export const unsendInput = z.object({ id: z.string().min(1) });
export type UnsendInput = z.infer<typeof unsendInput>;

export const unsendOutput = z.object({
  alreadyDone: z.array(z.string()),
  /** How many undecided approvals were withdrawn. */
  withdrew: z.number(),
  savedMemory: z.boolean(),
  /** An older message that a summary of the conversation may still mention. */
  inSummary: z.boolean(),
});
export type UnsendOutput = z.infer<typeof unsendOutput>;
