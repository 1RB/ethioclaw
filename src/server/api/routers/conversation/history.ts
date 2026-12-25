import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { Prisma } from "~/generated/prisma/client";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "../assistant/require-instance";
import { decodeCursor, encodeCursor } from "./cursor";
import { getShownApprovalIds } from "./get-shown-approval-ids";
import { historyInput, historyOutput } from "./history.schema";
import { loadCards } from "./load-cards";
import { loadOpenSuggestionIds } from "./load-open-suggestion-ids";
import { loadThreadMessages } from "./load-thread-messages";
import { isInThread, sqlTime } from "./message-sql";
import { purgeUnsentText } from "./purge-unsent-text";
import { encodeSince } from "./since";

const MAX_LIMIT = 200;
const positionRow = z.object({ id: z.string(), createdAt: z.date() });

export const history = protectedProcedure
  .input(historyInput)
  .output(historyOutput)
  .query(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    // Taken first, so whatever changes while this loads is sent again.
    const since = encodeSince(new Date());

    const until = input.untilId
      ? await db.message.findFirst({
          where: { id: input.untilId, instanceId },
          select: { createdAt: true },
        })
      : null;
    if (input.untilId && !until) {
      throw new TRPCError({ code: "NOT_FOUND", message: "That message is gone" });
    }
    if (!input.cursor) await purgeUnsentText(instanceId);

    const cursor = input.cursor ? decodeCursor(input.cursor) : null;
    const max = until ? MAX_LIMIT : input.limit;
    const rows = z.array(positionRow).parse(
      await db.$queryRaw`
        SELECT m.id, m."createdAt" FROM composio_claw_message m
        WHERE m."instanceId" = ${instanceId}
          AND ${
            cursor
              ? Prisma.sql`(m."createdAt", m.id) < (${sqlTime(cursor.createdAt)}, ${cursor.id})`
              : Prisma.sql`true`
          }
          AND ${isInThread()}
        ORDER BY m."createdAt" DESC, m.id DESC
        LIMIT ${max + 1}
      `,
    );

    const reached = until
      ? rows.filter(({ createdAt }) => createdAt >= until.createdAt).length
      : 0;
    const page = rows.slice(0, Math.min(max, Math.max(input.limit, reached)));
    const oldest = page.at(-1);

    const messages = await loadThreadMessages(db, {
      instanceId,
      ids: page.map(({ id }) => id),
    });
    const [cards, openSuggestionIds, instance] = await Promise.all([
      loadCards(db, {
        instanceId,
        OR: [
          { id: { in: getShownApprovalIds(messages) } },
          { messageId: { in: messages.map(({ id }) => id) } },
        ],
      }),
      loadOpenSuggestionIds(db, instanceId),
      db.composioClawInstance.findUniqueOrThrow({
        where: { id: instanceId },
        select: { lastReadAt: true },
      }),
    ]);

    return {
      messages,
      nextCursor:
        oldest && rows.length > page.length ? encodeCursor(oldest) : null,
      lastReadAt: instance.lastReadAt,
      cards,
      openSuggestionIds,
      since,
    };
  });
