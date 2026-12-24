import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { requireInstance } from "../assistant/require-instance";
import { editMessage } from "./edit-message";
import { editInput, editOutput } from "./edit.schema";
import { ensureAnswered } from "./ensure-answered";

/** Refused with CONFLICT once the message is too old. */
export const edit = protectedProcedure
  .input(editInput)
  .output(editOutput)
  .mutation(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    const result = await editMessage({ instanceId, ...input });

    switch (result.outcome) {
      case "not_found":
        throw new TRPCError({ code: "NOT_FOUND", message: "That message is gone" });
      case "too_late":
        throw new TRPCError({
          code: "CONFLICT",
          message: "This message can't be edited any more",
        });
      case "rerun":
      case "correction":
        ensureAnswered(instanceId);
    }
    return result;
  });
