import { Skeleton } from "~/components/ui/skeleton";

const SECTIONS = [
  { id: "waiting", heading: "w-24", rows: ["w-3/5", "w-1/2"] },
  { id: "scheduled", heading: "w-16", rows: ["w-4/5", "w-2/3", "w-2/5"] },
];

export function TodaySkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-9">
      {SECTIONS.map(({ id, heading, rows }) => (
        <div key={id}>
          <Skeleton className={`mb-2 h-3.5 ${heading}`} />
          {rows.map((width) => (
            <div
              key={width}
              className="flex h-14 flex-col justify-center gap-2"
            >
              <Skeleton className={`h-4 ${width}`} />
              <Skeleton className="h-3 w-28" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
