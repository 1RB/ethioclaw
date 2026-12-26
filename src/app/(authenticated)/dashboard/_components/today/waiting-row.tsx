"use client";

import moment from "moment-timezone";
import { ChevronRight } from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";
import { AppIcon } from "../approval/app-icon";
import { formatDay } from "../format-time";

interface WaitingRowProps {
  approval: RouterOutputs["assistant"]["listApprovals"][number];
  now: number;
  timezone: string;
  onReview: () => void;
}

export function WaitingRow({
  approval,
  now,
  timezone,
  onReview,
}: WaitingRowProps) {
  const { title, app, expiresAt } = approval;
  const day = formatDay(expiresAt, now, timezone);
  const time = moment.tz(expiresAt, timezone).format("h:mm A");

  return (
    <button
      type="button"
      onClick={onReview}
      className="focus-visible:ring-ring rounded-control flex min-h-15 w-full items-center gap-3 py-2.5 text-left outline-none focus-visible:ring-2"
    >
      <AppIcon app={app} size={22} />
      <span className="min-w-0 flex-1">
        <span className="text-row line-clamp-2 font-medium break-words">
          {title}
        </span>
        <span className="text-muted-foreground text-detail block truncate">
          {app.name}, until {day.replace(/^T(?=o)/, "t")} {time}
        </span>
      </span>
      <span className="text-signal text-detail shrink-0 font-medium">
        Review
      </span>
      <ChevronRight aria-hidden className="text-signal -ml-2 size-4 shrink-0" />
    </button>
  );
}
