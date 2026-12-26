import "server-only";
import { z } from "zod";
import { env } from "~/env";
import vercelConfig from "../../../../../../vercel.json";

const hostSchedule = z.object({
  crons: z.array(z.object({ path: z.string(), schedule: z.string() })),
});

/**
 * The time in UTC, as "HH:mm", of the one check a day that this host does for
 * due work. Null if it checks more often, or if something else does the checking.
 */
export function getDailyCheck(): string | null {
  // The worker looks every minute.
  if (!process.env.VERCEL || env.WORKER_URL) return null;
  const { crons } = hostSchedule.parse(vercelConfig);
  const schedule = crons.find(({ path }) => path === "/api/cron/trustclaw");
  const [, minute, hour] =
    /^(\d{1,2}) (\d{1,2}) \* \* \*$/.exec(schedule?.schedule ?? "") ?? [];
  return hour && minute
    ? `${hour.padStart(2, "0")}:${minute.padStart(2, "0")}`
    : null;
}
