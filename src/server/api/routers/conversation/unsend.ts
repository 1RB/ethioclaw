import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { unsendInput, unsendOutput } from "./unsend.schema";

export const unsend = protectedProcedure
  .input(unsendInput)
  .output(unsendOutput)
  .mutation(() => {
    throw notImplemented("conversation.unsend");
  });
