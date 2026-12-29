import moment from "moment-timezone";
import type { RouterOutputs } from "~/clients/trpc";
import { ActivityRow } from "./activity-row";

type ActivityItem = RouterOutputs["assistant"]["getActivity"]["items"][number];

interface ActivityDaysProps {
  items: ActivityItem[];
  timezone: string;
}

function formatDay(day: string, timezone: string): string {
  const date = moment.tz(day, timezone);
  const now = moment.tz(timezone);
  if (date.isSame(now, "day")) return "Today";
  if (date.isSame(now.clone().subtract(1, "day"), "day")) return "Yesterday";
  return date.format(date.isSame(now, "year") ? "dddd D MMMM" : "D MMMM YYYY");
}

export function ActivityDays({ items, timezone }: ActivityDaysProps) {
  const days = new Map<string, ActivityItem[]>();
  for (const item of items) {
    const day = moment.tz(item.at, timezone).format("YYYY-MM-DD");
    const existing = days.get(day);
    if (existing) existing.push(item);
    else days.set(day, [item]);
  }

  return (
    <div className="space-y-9">
      {[...days].map(([day, dayItems]) => (
        <section key={day}>
          <h2 className="text-muted-foreground text-detail mb-1 font-normal tracking-normal">
            {formatDay(day, timezone)}
          </h2>
          <ul>
            {dayItems.map((item, index) => (
              // Some models reuse tool call ids, so the id alone isn't unique.
              <ActivityRow
                key={`${item.id}-${index}`}
                item={item}
                timezone={timezone}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
