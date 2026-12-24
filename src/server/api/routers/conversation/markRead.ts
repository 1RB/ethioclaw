import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { markReadInput, markReadOutput } from "./markRead.schema";

export const markRead = protectedProcedure
  .input(markReadInput)
  .output(markReadOutput)
  .mutation(() => {
    throw notImplemented("conversation.markRead");
  });
