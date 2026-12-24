import { z } from "zod";
import { Prisma } from "~/generated/prisma/client";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { requireInstance } from "../assistant/require-instance";
import { decodeCursor, encodeCursor } from "./cursor";
import { getSnippet } from "./get-snippet";
import { isInThread, messageParts, sqlTime } from "./message-sql";
import { searchInput, searchOutput } from "./search.schema";
import { stripMarkdown } from "./strip-markdown";

const PAGE_SIZE = 30;

const hitRow = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  createdAt: z.date(),
  text: z.string(),
});

export const search = protectedProcedure
  .input(searchInput)
  .output(searchOutput)
  .query(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    const cursor = input.cursor ? decodeCursor(input.cursor) : null;
    const pattern = `%${input.query.replace(/[\\%_]/g, "\\$&")}%`;

    // Text that shows only while a request is undecided may be hidden by now.
    const rows = z.array(hitRow).parse(
      await db.$queryRaw`
        SELECT m.id, m.role::text AS role, m."createdAt", hit.text
        FROM composio_claw_message m
        CROSS JOIN LATERAL (
          SELECT part ->> 'text' AS text
          FROM ${messageParts} AS part
          WHERE part ->> 'type' = 'text'
            AND NOT jsonb_exists(part, 'whilePending')
            AND part ->> 'text' ILIKE ${pattern}
          LIMIT 1
        ) hit
        WHERE m."instanceId" = ${instanceId}
          AND m."deletedAt" IS NULL
          AND ${
            cursor
              ? Prisma.sql`(m."createdAt", m.id) < (${sqlTime(cursor.createdAt)}, ${cursor.id})`
              : Prisma.sql`true`
          }
          AND ${isInThread()}
        ORDER BY m."createdAt" DESC, m.id DESC
        LIMIT ${PAGE_SIZE + 1}
      `,
    );
    const page = rows.slice(0, PAGE_SIZE);
    const oldest = page.at(-1);

    return {
      hits: page.map(({ id, role, createdAt, text }) => ({
        messageId: id,
        role,
        // Their own messages are shown as they typed them.
        snippet: getSnippet(
          role === "assistant" ? stripMarkdown(text) : text,
          input.query,
        ),
        at: createdAt,
      })),
      nextCursor:
        oldest && rows.length > PAGE_SIZE ? encodeCursor(oldest) : null,
    };
  });
