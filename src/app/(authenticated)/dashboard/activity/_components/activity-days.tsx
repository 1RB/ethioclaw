import moment from "moment";
import type { RouterOutputs } from "~/clients/trpc";
import { ActivityRow } from "./activity-row";

type ActivityItem = RouterOutputs["assistant"]["getActivity"]["items"][number];

function formatDay(day: string): string {
  const date = moment(day);
  if (date.isSame(moment(), "day")) return "Today";
  if (date.isSame(moment().subtract(1, "day"), "day")) return "Yesterday";
  return date.format(
    date.isSame(moment(), "year") ? "dddd, MMMM D" : "MMMM D, YYYY",
  );
}

export function ActivityDays({ items }: { items: ActivityItem[] }) {
  const days = new Map<string, ActivityItem[]>();
  for (const item of items) {
    const day = moment(item.at).format("YYYY-MM-DD");
    const existing = days.get(day);
    if (existing) existing.push(item);
    else days.set(day, [item]);
  }

  return (
    <div className="space-y-8">
      {[...days].map(([day, dayItems]) => (
        <section
          key={day}
          className="@3xl:grid @3xl:grid-cols-[11rem_minmax(0,1fr)] @3xl:gap-x-6"
        >
          <h2 className="text-section @3xl:pt-3">{formatDay(day)}</h2>
          <ul className="divide-border border-border mt-2 divide-y border-t @3xl:mt-0">
            {dayItems.map((item, index) => (
              // Some models reuse tool call ids, so the id alone isn't unique.
              <ActivityRow key={`${item.id}-${index}`} item={item} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
