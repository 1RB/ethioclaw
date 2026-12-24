import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { answerInput, answerOutput } from "./answer.schema";

/** Puts a message that was stopped or restored back in the queue. */
export const answer = protectedProcedure
  .input(answerInput)
  .output(answerOutput)
  .mutation(() => {
    throw notImplemented("conversation.answer");
  });
