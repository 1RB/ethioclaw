import { protectedProcedure } from "~/server/api/trpc";
import { notImplemented } from "./not-implemented";
import { editInput, editOutput } from "./edit.schema";

/** Refused with CONFLICT once the message is too old. */
export const edit = protectedProcedure
  .input(editInput)
  .output(editOutput)
  .mutation(() => {
    throw notImplemented("conversation.edit");
  });
