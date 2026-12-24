import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { unsubscribePushInput, unsubscribePushOutput } from "./unsubscribePush.schema";

export const unsubscribePush = protectedProcedure
  .input(unsubscribePushInput)
  .output(unsubscribePushOutput)
  .mutation(() => {
    throw notImplemented("conversation.unsubscribePush");
  });
