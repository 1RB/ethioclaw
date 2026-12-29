import { cn } from "~/lib/utils";
import { formatCount } from "./format-count";

interface UsageStatsProps {
  stats: { label: string; value: number }[];
}

export function UsageStats({ stats }: UsageStatsProps) {
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-x-4 gap-y-5",
        stats.length > 2 && "@xl:grid-cols-4",
      )}
    >
      {stats.map(({ label, value }) => (
        <div key={label}>
          <dt className="text-muted-foreground text-row">{label}</dt>
          <dd className="mt-0.5 text-xl font-semibold tabular-nums">
            {formatCount(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
