import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { stepsInput, stepsOutput } from "./steps.schema";

/** The calls of one reply with their full inputs and outputs. */
export const steps = protectedProcedure
  .input(stepsInput)
  .output(stepsOutput)
  .query(() => {
    throw notImplemented("conversation.steps");
  });
