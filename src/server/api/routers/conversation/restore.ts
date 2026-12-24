import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { restoreInput, restoreOutput } from "./restore.schema";

export const restore = protectedProcedure
  .input(restoreInput)
  .output(restoreOutput)
  .mutation(() => {
    throw notImplemented("conversation.restore");
  });
