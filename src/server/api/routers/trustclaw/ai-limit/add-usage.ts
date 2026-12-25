import { db } from "~/server/clients/db";
import { aiUsageRow, type AiUsageRow } from "./ai-usage.schema";

/**
 * Adds to both counts in one statement and returns what they are now. If the
 * account was deleted meanwhile, only everyone's count goes up.
 */
export async function addUsage(
  userId: string,
  day: string,
  micros: number,
): Promise<AiUsageRow> {
  const [row] = aiUsageRow.array().parse(
    await db.$queryRaw`
      WITH own AS (
        INSERT INTO ai_usage ("userId", day, "costMicros")
        SELECT id, ${day}::date, ${micros}::bigint
        FROM "user" WHERE id = ${userId}
        ON CONFLICT ("userId", day) DO UPDATE
          SET "costMicros" = ai_usage."costMicros" + EXCLUDED."costMicros"
        RETURNING "costMicros"
      ), everyone AS (
        INSERT INTO ai_usage_total (day, "costMicros")
        VALUES (${day}::date, ${micros}::bigint)
        ON CONFLICT (day) DO UPDATE
          SET "costMicros" = ai_usage_total."costMicros" + EXCLUDED."costMicros"
        RETURNING "costMicros"
      )
      SELECT
        (SELECT "createdAt" FROM "user" WHERE id = ${userId}) AS "createdAt",
        COALESCE((SELECT "costMicros" FROM own), 0) AS "userMicros",
        (SELECT "costMicros" FROM everyone) AS "totalMicros"
    `,
  );
  return row!;
}
