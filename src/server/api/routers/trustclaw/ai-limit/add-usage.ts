import { db } from "~/server/clients/db";
import { aiUsageRow, type AiUsageRow } from "./ai-usage.schema";

/** What a call cost in millionths of a dollar, by whose key it went to. */
export interface CallCosts {
  app: number;
  own: number;
}

/**
 * Adds to both counts in one statement and returns what they are now. If the
 * account was deleted meanwhile, only everyone's count goes up.
 */
export async function addUsage(
  userId: string,
  day: string,
  { app, own }: CallCosts,
): Promise<AiUsageRow> {
  const [row] = aiUsageRow.array().parse(
    await db.$queryRaw`
      WITH own AS (
        INSERT INTO ai_usage ("userId", day, "costMicros", "ownMicros", "ownAt")
        SELECT id, ${day}::date, ${app}::bigint, ${own}::bigint,
          CASE WHEN ${own}::bigint > 0 THEN now() AT TIME ZONE 'utc' END
        FROM "user" WHERE id = ${userId}
        ON CONFLICT ("userId", day) DO UPDATE
          SET "costMicros" = ai_usage."costMicros" + EXCLUDED."costMicros",
              "ownMicros" = ai_usage."ownMicros" + EXCLUDED."ownMicros",
              "ownAt" = COALESCE(EXCLUDED."ownAt", ai_usage."ownAt")
        RETURNING "costMicros"
      ), everyone AS (
        INSERT INTO ai_usage_total (day, "costMicros")
        VALUES (${day}::date, ${app}::bigint)
        ON CONFLICT (day) DO UPDATE
          SET "costMicros" = ai_usage_total."costMicros" + EXCLUDED."costMicros"
        RETURNING "costMicros"
      )
      SELECT
        (SELECT "createdAt" FROM "user" WHERE id = ${userId}) AS "createdAt",
        COALESCE((SELECT "costMicros" FROM own), 0) AS "userMicros",
        (SELECT "costMicros" FROM everyone) AS "totalMicros",
        ${own > 0}::boolean AS "isOwnKeyBusy",
        (
          SELECT COALESCE(problem::text, 'works') FROM own_key
          WHERE "userId" = ${userId}
        ) AS "ownKey"
    `,
  );
  return row!;
}
