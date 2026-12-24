import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { getRunStatus } from "./agent/run-status";
import { getHistoryInput } from "./getHistory.schema";

export const getHistory = protectedProcedure
  .input(getHistoryInput)
  .query(async ({ input, ctx }) => {
    const userId = ctx.session.user.id;

    const instance = await db.composioClawInstance.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!instance) {
      return { messages: [], nextCursor: undefined };
    }

    const messages = await db.message.findMany({
      where: {
        instanceId: instance.id,
        messageType: "regular",
        ...(input.cursor ? { createdAt: { lt: new Date(input.cursor) } } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: input.limit + 1,
      select: {
        id: true,
        role: true,
        content: true,
        source: true,
        inputTokens: true,
        outputTokens: true,
        runStatus: true,
        heartbeatAt: true,
        createdAt: true,
      },
    });

    let nextCursor: string | undefined;
    if (messages.length > input.limit) {
      messages.pop();
      nextCursor = messages[messages.length - 1]?.createdAt.toISOString();
    }

    return {
      messages: messages
        .reverse()
        .map(({ heartbeatAt, runStatus, ...message }) => ({
          ...message,
          runStatus: getRunStatus({ runStatus, heartbeatAt }),
        })),
      nextCursor,
    };
  });
