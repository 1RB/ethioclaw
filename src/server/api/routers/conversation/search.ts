import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { searchInput, searchOutput } from "./search.schema";

export const search = protectedProcedure
  .input(searchInput)
  .output(searchOutput)
  .query(() => {
    throw notImplemented("conversation.search");
  });
