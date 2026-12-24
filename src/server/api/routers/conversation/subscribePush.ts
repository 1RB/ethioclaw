import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { subscribePushInput, subscribePushOutput } from "./subscribePush.schema";

export const subscribePush = protectedProcedure
  .input(subscribePushInput)
  .output(subscribePushOutput)
  .mutation(() => {
    throw notImplemented("conversation.subscribePush");
  });
