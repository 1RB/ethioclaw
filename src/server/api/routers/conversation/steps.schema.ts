import { z } from "zod";
import { threadToolPart } from "./thread-message";

export const stepsInput = z.object({ replyId: z.string().min(1) });
export type StepsInput = z.infer<typeof stepsInput>;

export const stepsOutput = z.object({ steps: z.array(threadToolPart) });
export type StepsOutput = z.infer<typeof stepsOutput>;
