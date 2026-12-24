import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { composingOutput } from "./composing.schema";

/** Says that the user is typing, so that a run waits for them. */
export const composing = protectedProcedure
  .output(composingOutput)
  .mutation(() => {
    throw notImplemented("conversation.composing");
  });
