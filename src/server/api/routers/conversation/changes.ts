import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { changesInput, changesOutput } from "./changes.schema";

export const changes = protectedProcedure
  .input(changesInput)
  .output(changesOutput)
  .query(() => {
    throw notImplemented("conversation.changes");
  });
