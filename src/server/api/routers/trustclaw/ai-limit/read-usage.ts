import { db } from "~/server/clients/db";
import { aiUsageRow, type AiUsageRow } from "./ai-usage.schema";

/** What was used on `day`, by this user and by everyone. */
export async function readUsage(
  userId: string,
  day: string,
): Promise<AiUsageRow> {
  const [row] = aiUsageRow.array().parse(
    await db.$queryRaw`
      SELECT
        (SELECT "createdAt" FROM "user" WHERE id = ${userId}) AS "createdAt",
        COALESCE((
          SELECT "costMicros" FROM ai_usage
          WHERE "userId" = ${userId} AND day = ${day}::date
        ), 0) AS "userMicros",
        COALESCE((
          SELECT "costMicros" FROM ai_usage_total WHERE day = ${day}::date
        ), 0) AS "totalMicros"
    `,
  );
  return row!;
}
