import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { pushStatusOutput } from "./pushStatus.schema";

export const pushStatus = protectedProcedure
  .output(pushStatusOutput)
  .query(() => {
    throw notImplemented("conversation.pushStatus");
  });
