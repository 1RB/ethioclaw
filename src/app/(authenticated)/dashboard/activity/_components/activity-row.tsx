import moment from "moment";
import type { RouterOutputs } from "~/clients/trpc";
import { cn } from "~/lib/utils";
import { INTERRUPTED_MESSAGE } from "~/server/api/routers/assistant/get-approval-state";

type ActivityItem = RouterOutputs["assistant"]["getActivity"]["items"][number];

const OUTCOMES = {
  done: { label: "Done", className: "text-muted-foreground" },
  failed: { label: "Failed", className: "text-destructive" },
  held: { label: "Held for your OK", className: "text-muted-foreground" },
  running: { label: "Running now", className: "text-muted-foreground" },
  interrupted: { label: "Interrupted", className: "text-destructive" },
  skipped: { label: "Skipped", className: "text-muted-foreground" },
  withdrawn: { label: "Withdrawn", className: "text-muted-foreground" },
  expired: { label: "Expired", className: "text-muted-foreground" },
} as const;

const SOURCES = {
  web: "Web",
  telegram: "Telegram",
  cron: "Scheduled",
} as const;

export function ActivityRow({ item }: { item: ActivityItem }) {
  const outcome = OUTCOMES[item.outcome];

  return (
    <li className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium break-words">{item.title}</p>
        {item.detail && (
          <p className="text-muted-foreground mt-0.5 line-clamp-2 text-sm break-words">
            {item.detail}
          </p>
        )}
        {item.outcome === "interrupted" && (
          <p className="mt-0.5 text-sm">{INTERRUPTED_MESSAGE}</p>
        )}
        <p className="text-muted-foreground mt-1 text-xs">
          <time dateTime={moment(item.at).toISOString()}>
            {moment(item.at).format("h:mm A")}
          </time>
          {" · "}
          {SOURCES[item.source]}
          {item.member && ` · By ${item.member}`}
          {item.approved && " · You approved"}
        </p>
      </div>
      <span className={cn("shrink-0 text-sm", outcome.className)}>
        {outcome.label}
      </span>
    </li>
  );
}
