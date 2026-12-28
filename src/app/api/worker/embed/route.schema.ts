import { z } from "zod";

export const workerEmbedInput = z.object({ text: z.string().min(1) });
/** Null if the app has no key for it. */
export const workerEmbedOutput = z
  .object({
    embedding: z.array(z.number()),
    tokens: z.number(),
  })
  .nullable();
export type WorkerEmbedOutput = z.infer<typeof workerEmbedOutput>;
