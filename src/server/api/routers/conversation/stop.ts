import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { stopInput, stopOutput } from "./stop.schema";

export const stop = protectedProcedure
  .input(stopInput)
  .output(stopOutput)
  .mutation(() => {
    throw notImplemented("conversation.stop");
  });
