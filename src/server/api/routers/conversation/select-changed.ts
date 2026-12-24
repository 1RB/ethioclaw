import { z } from "zod";
import { Prisma } from "~/generated/prisma/client";
import type { Tx } from "../trustclaw/agent/conversation/with-instance-lock";
import { isInThread, sqlTime } from "./message-sql";
import type { Since } from "./since";

const MAX_ROWS = 200;

const changedRow = z.object({
  id: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
  isShown: z.boolean(),
});
const idRow = z.object({ id: z.string() });

export interface Changed {
  shownIds: string[];
  removedIds: string[];
  /** Set when there is more: where the next request goes on. */
  last: { id: string; updatedAt: Date } | null;
}

/**
 * The messages that a client has to hear about: those touched since then, the
 * newest reply, replies that say they are running, since a killed one can't
 * touch anything, and the turn before a new one, which has lost the options that
 * only the newest turn has.
 */
export async function selectChanged(
  client: Tx,
  { instanceId, since }: { instanceId: string; since: Since },
): Promise<Changed> {
  const touched = z.array(changedRow).parse(
    await client.$queryRaw`
      SELECT m.id, m."createdAt", m."updatedAt", ${isInThread()} AS "isShown"
      FROM composio_claw_message m
      WHERE m."instanceId" = ${instanceId}
        AND m."messageType" = 'regular'
        AND ${
          since.afterId === null
            ? Prisma.sql`m."updatedAt" >= ${sqlTime(since.from)}`
            : Prisma.sql`(m."updatedAt", m.id) > (${sqlTime(since.from)}, ${since.afterId})`
        }
      ORDER BY m."updatedAt", m.id
      LIMIT ${MAX_ROWS + 1}
    `,
  );
  const page = touched.slice(0, MAX_ROWS);
  const last = touched.length > MAX_ROWS ? (page.at(-1) ?? null) : null;

  const added = page
    .map(({ createdAt }) => createdAt)
    .filter((createdAt) => createdAt >= since.from)
    .sort((a, b) => a.getTime() - b.getTime())[0];

  const always = z.array(idRow).parse(
    await client.$queryRaw`
      (
        SELECT m.id FROM composio_claw_message m
        WHERE m."instanceId" = ${instanceId} AND m.role = 'assistant'
          AND ${isInThread()}
        ORDER BY m."createdAt" DESC, m.id DESC LIMIT 1
      ) UNION (
        SELECT m.id FROM composio_claw_message m
        WHERE m."instanceId" = ${instanceId} AND m.role = 'assistant'
          AND m."runStatus" = 'running' AND ${isInThread()}
        ORDER BY m."createdAt" DESC LIMIT 5
      )
      ${
        added
          ? Prisma.sql`UNION (
              SELECT m.id FROM composio_claw_message m
              WHERE m."instanceId" = ${instanceId} AND ${isInThread()}
                AND m."turnId" = (
                  SELECT earlier."turnId" FROM composio_claw_message earlier
                  WHERE earlier."instanceId" = ${instanceId}
                    AND earlier."turnId" IS NOT NULL
                    AND earlier."createdAt" < ${sqlTime(added)}
                  ORDER BY earlier."createdAt" DESC LIMIT 1
                )
              LIMIT 50
            )`
          : Prisma.empty
      }
    `,
  );

  return {
    shownIds: [
      ...new Set([
        ...page.filter(({ isShown }) => isShown).map(({ id }) => id),
        ...always.map(({ id }) => id),
      ]),
    ],
    removedIds: page.filter(({ isShown }) => !isShown).map(({ id }) => id),
    last,
  };
}
