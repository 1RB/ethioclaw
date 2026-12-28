import { db } from "~/server/clients/db";
import { computeNextRunSafe } from "~/server/api/routers/trustclaw/agent/tools/cron-utils";
import { RUNNING_LOCK } from "./running-lock";

/**
 * Lets go of jobs whose process died in the middle. They may have sent something
 * already, so they wait for their next time and don't start again.
 */
export async function releaseBrokenJobs(lockTimeout: Date): Promise<void> {
  const broken = await db.cronJob.findMany({
    where: {
      lockedAt: { lt: lockTimeout },
      lockedBy: { startsWith: RUNNING_LOCK },
    },
    select: { id: true, expression: true, timezone: true, lockedBy: true },
  });
  await Promise.all(
    broken.map(({ id, expression, timezone, lockedBy }) =>
      db.cronJob.updateMany({
        where: { id, lockedBy, lockedAt: { lt: lockTimeout } },
        data: {
          nextRunAt: computeNextRunSafe(expression, timezone),
          lockedAt: null,
          lockedBy: null,
          lastError: "It broke off before it was finished",
        },
      }),
    ),
  );
}
