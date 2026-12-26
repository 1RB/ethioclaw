import { z } from "zod";

export const workerEmbedInput = z.object({ text: z.string().min(1) });
export const workerEmbedOutput = z.object({
  embedding: z.array(z.number()),
  tokens: z.number(),
});
export type WorkerEmbedOutput = z.infer<typeof workerEmbedOutput>;
