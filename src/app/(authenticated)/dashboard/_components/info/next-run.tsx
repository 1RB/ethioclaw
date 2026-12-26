import Link from "next/link";
import type { RouterOutputs } from "~/clients/trpc";
import { getRunTime } from "../../automations/_components/get-run-time";
import { formatDayAndTime } from "../format-time";

interface NextRunProps {
  nextJob: RouterOutputs["assistant"]["getOverview"]["nextJob"];
  /** See `getDailyCheck`. */
  dailyCheck?: string | null;
  now: number;
  timezone: string;
}

export function NextRun({
  nextJob,
  dailyCheck = null,
  now,
  timezone,
}: NextRunProps) {
  if (!nextJob?.nextRunAt) return null;

  const { kind, prompt } = nextJob;
  const runAt = getRunTime(nextJob.nextRunAt, dailyCheck);
  const time = formatDayAndTime(runAt, now, timezone);
  const when =
    runAt.getTime() <= now
      ? "due now"
      : dailyCheck
        ? time.replace(" at ", " around ")
        : time;

  return (
    <Link
      href="/dashboard/automations"
      className="text-muted-foreground hover:text-foreground focus-visible:ring-ring text-detail mt-1 flex min-h-11 max-w-full items-center rounded-md px-2 transition-colors outline-none focus-visible:ring-2 @3xl:-mx-2"
    >
      <span className="line-clamp-2 text-balance break-words">
        Next: {kind === "brief" ? "your brief" : prompt}, {when}
      </span>
    </Link>
  );
}
