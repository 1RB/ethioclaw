import { z } from "zod";
import { threadMessage } from "./thread-message";

export const answerInput = z.object({ id: z.string().min(1) });
export type AnswerInput = z.infer<typeof answerInput>;

export const answerOutput = z.object({ message: threadMessage });
export type AnswerOutput = z.infer<typeof answerOutput>;
