import { z } from "zod";

export const retryInput = z.object({ replyId: z.string().min(1) });
export type RetryInput = z.infer<typeof retryInput>;

export const retryOutput = z.object({ outcome: z.enum(["rerun", "continue"]) });
export type RetryOutput = z.infer<typeof retryOutput>;
