import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { getActiveRun } from "./agent/active-run";
import { getRunStatus } from "./agent/run-status";
import { getReplyInput } from "./getReply.schema";

/** The reply to a message, or null if the message never arrived. */
export const getReply = protectedProcedure
  .input(getReplyInput)
  .query(async ({ ctx, input }) => {
    const row = await db.message.findFirst({
      where: {
        replyToId: input.userMessageId,
        instance: { userId: ctx.session.user.id },
      },
      select: {
        id: true,
        instanceId: true,
        role: true,
        content: true,
        runStatus: true,
        heartbeatAt: true,
      },
    });
    if (!row) return null;

    const { instanceId, heartbeatAt, ...message } = row;
    const active = await getActiveRun(instanceId);
    return {
      message: {
        ...message,
        runStatus: getRunStatus({ runStatus: row.runStatus, heartbeatAt }),
      },
      /** Set when the reply is still streaming and can be followed. */
      run: active?.messageId === row.id ? active : null,
    };
  });
