import moment from "moment-timezone";
import type { RouterOutputs } from "~/clients/trpc";
import { INTERRUPTED_MESSAGE } from "~/server/api/routers/assistant/get-approval-state";

type ActivityItem = RouterOutputs["assistant"]["getActivity"]["items"][number];

/** Only what isn't usual is said: that it went well, on the web, is. */
const OUTCOMES = {
  done: null,
  failed: "Failed",
  held: "Waiting for you",
  running: "Running now",
  interrupted: "Interrupted",
  skipped: "Skipped",
  withdrawn: "Withdrawn",
  expired: "Expired",
} as const;

const SOURCES = {
  web: null,
  telegram: "Telegram",
  cron: "Scheduled",
} as const;

interface ActivityRowProps {
  item: ActivityItem;
  timezone: string;
}

export function ActivityRow({ item, timezone }: ActivityRowProps) {
  const at = moment.tz(item.at, timezone);
  const outcome = OUTCOMES[item.outcome];
  const isProblem = item.outcome === "failed" || item.outcome === "interrupted";
  // What was done comes last, since it can be long and is cut then
  const facts = [
    SOURCES[item.source],
    item.member && `By ${item.member}`,
    item.approved && "You approved",
    item.detail,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className="py-2.5">
      <div className="flex items-baseline gap-4">
        <p className="text-row min-w-0 flex-1 font-medium break-words">
          {item.title}
        </p>
        <time
          dateTime={at.toISOString()}
          className="text-muted-foreground text-detail shrink-0 tabular-nums"
        >
          {at.format("h:mm A")}
        </time>
      </div>
      {(outcome ?? facts) && (
        <p className="text-muted-foreground text-detail line-clamp-2 break-words">
          {outcome && (
            <span className={isProblem ? "text-destructive" : undefined}>
              {outcome}
            </span>
          )}
          {outcome && facts && " · "}
          {facts}
        </p>
      )}
      {item.outcome === "interrupted" && (
        <p className="text-detail mt-0.5">{INTERRUPTED_MESSAGE}</p>
      )}
    </li>
  );
}
