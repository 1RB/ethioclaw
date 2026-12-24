import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { historyInput, historyOutput } from "./history.schema";

export const history = protectedProcedure
  .input(historyInput)
  .output(historyOutput)
  .query(() => {
    throw notImplemented("conversation.history");
  });
