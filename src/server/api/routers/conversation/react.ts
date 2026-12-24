import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { reactInput, reactOutput } from "./react.schema";

export const react = protectedProcedure
  .input(reactInput)
  .output(reactOutput)
  .mutation(() => {
    throw notImplemented("conversation.react");
  });
