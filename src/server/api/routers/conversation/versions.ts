import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { versionsInput, versionsOutput } from "./versions.schema";

export const versions = protectedProcedure
  .input(versionsInput)
  .output(versionsOutput)
  .query(() => {
    throw notImplemented("conversation.versions");
  });
