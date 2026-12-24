import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { retryInput, retryOutput } from "./retry.schema";

export const retry = protectedProcedure
  .input(retryInput)
  .output(retryOutput)
  .mutation(() => {
    throw notImplemented("conversation.retry");
  });
