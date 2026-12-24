import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { getOverviewOutput } from "./getOverview.schema";

export const getOverview = protectedProcedure
  .output(getOverviewOutput)
  .query(() => {
    throw new TRPCError({
      code: "NOT_IMPLEMENTED",
      message: "assistant.getOverview is not built yet",
    });
  });
