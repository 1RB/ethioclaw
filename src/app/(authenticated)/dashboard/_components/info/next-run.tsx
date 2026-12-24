import Link from "next/link";
import { CalendarClock } from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";
import { formatDayAndTime } from "../format-time";

interface NextRunProps {
  nextJob: RouterOutputs["assistant"]["getHome"]["nextJob"];
  now: number;
  timezone: string;
}

export function NextRun({ nextJob, now, timezone }: NextRunProps) {
  if (!nextJob?.nextRunAt) return null;

  const { nextRunAt, kind, prompt } = nextJob;
  const when =
    nextRunAt.getTime() <= now
      ? "due now"
      : formatDayAndTime(nextRunAt, now, timezone);

  return (
    <Link
      href="/dashboard/automations"
      className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex min-h-11 items-center gap-2 rounded-md text-sm transition-colors outline-none focus-visible:ring-2"
    >
      <CalendarClock aria-hidden className="size-4 shrink-0" />
      <span className="shrink-0">Next, {when}:</span>
      <span className="min-w-0 truncate">
        {kind === "brief" ? "your brief" : prompt}
      </span>
    </Link>
  );
}
