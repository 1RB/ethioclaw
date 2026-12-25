import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "../assistant/require-instance";
import { getText } from "./replace-text";
import { versionsInput, versionsOutput } from "./versions.schema";

/** Oldest first. The last one is the message as it is now. */
export const versions = protectedProcedure
  .input(versionsInput)
  .output(versionsOutput)
  .query(async ({ ctx, input: { id } }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    const message = await db.message.findFirst({
      where: { id, instanceId, role: "user", deletedAt: null },
      select: {
        content: true,
        createdAt: true,
        revisions: {
          orderBy: { createdAt: "asc" },
          select: { content: true, replacedReplyId: true, createdAt: true },
        },
      },
    });
    if (!message) throw new TRPCError({ code: "NOT_FOUND" });

    const { revisions } = message;
    const replies = await db.message.findMany({
      where: {
        instanceId,
        id: { in: revisions.flatMap(({ replacedReplyId }) => replacedReplyId ?? []) },
      },
      select: { id: true, content: true },
    });
    const replyTexts = new Map(
      replies.flatMap(({ id, content }) => {
        const text = getText(content).trim();
        return text ? [[id, text] as const] : [];
      }),
    );

    // A revision is made when its text is replaced, so each version began when
    // the one before it ended.
    return [...revisions, { ...message, replacedReplyId: null }].map(
      ({ content, replacedReplyId }, index) => ({
        text: getText(content),
        at: revisions[index - 1]?.createdAt ?? message.createdAt,
        replacedReply: replyTexts.get(replacedReplyId ?? "") ?? null,
      }),
    );
  });
