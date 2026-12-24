import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { isSilentTool } from "../assistant/describe-tool-use";
import { requireInstance } from "../assistant/require-instance";
import { storedContent } from "../trustclaw/agent/stored-content.schema";
import { stepsInput, stepsOutput } from "./steps.schema";
import { toThreadToolPart } from "./to-thread-parts";

/** The calls of one reply with their full inputs and outputs. */
export const steps = protectedProcedure
  .input(stepsInput)
  .output(stepsOutput)
  .query(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    const reply = await db.message.findFirst({
      where: {
        id: input.replyId,
        instanceId,
        role: "assistant",
        messageType: "regular",
      },
      select: { content: true },
    });
    if (!reply) throw new TRPCError({ code: "NOT_FOUND" });

    return {
      steps: storedContent
        .parse(reply.content)
        .flatMap((part) =>
          part.type === "dynamic-tool" && !isSilentTool(part.toolName)
            ? [toThreadToolPart(part, { trimReads: false })]
            : [],
        ),
    };
  });
