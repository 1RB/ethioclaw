import moment from "moment";
import type { RouterOutputs } from "~/clients/trpc";
import { cn } from "~/lib/utils";
import { INTERRUPTED_MESSAGE } from "~/server/api/routers/assistant/get-approval-state";

type ActivityItem = RouterOutputs["assistant"]["getActivity"]["items"][number];

const OUTCOMES = {
  done: { label: "Done", className: "text-muted-foreground" },
  failed: { label: "Failed", className: "text-destructive" },
  held: { label: "Waiting for you", className: "text-muted-foreground" },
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
    <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3">
      <div className="min-w-0 grow basis-32">
        <p className="text-row font-medium break-words">{item.title}</p>
        {item.detail && (
          <p className="text-muted-foreground text-row mt-0.5 line-clamp-2 break-words">
            {item.detail}
          </p>
        )}
        {item.outcome === "interrupted" && (
          <p className="text-row mt-0.5">{INTERRUPTED_MESSAGE}</p>
        )}
        <p className="text-muted-foreground text-detail mt-1">
          <time dateTime={moment(item.at).toISOString()}>
            {moment(item.at).format("h:mm A")}
          </time>
          {" · "}
          {SOURCES[item.source]}
          {item.member && ` · By ${item.member}`}
          {item.approved && " · You approved"}
        </p>
      </div>
      <span className={cn("text-row shrink-0", outcome.className)}>
        {outcome.label}
      </span>
    </li>
  );
}
