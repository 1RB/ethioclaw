import { z } from "zod";

export const markReadInput = z.object({ messageId: z.string().min(1) });
export type MarkReadInput = z.infer<typeof markReadInput>;

export const markReadOutput = z.object({ lastReadAt: z.date() });
export type MarkReadOutput = z.infer<typeof markReadOutput>;
