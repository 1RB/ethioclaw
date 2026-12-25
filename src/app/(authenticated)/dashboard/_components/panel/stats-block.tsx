import type { PanelBlock } from "~/server/api/routers/trustclaw/agent/tools/panel-save.schema";
import { cn } from "~/lib/utils";

type StatsBlockProps = Pick<Extract<PanelBlock, { type: "stats" }>, "items">;

export function StatsBlock({ items }: StatsBlockProps) {
  return (
    <dl
      className={cn("grid gap-x-6 gap-y-4", items.length > 1 && "grid-cols-2")}
    >
      {items.map(({ label, value, note }, i) => (
        <div key={`${i}-${label}`} className="min-w-0">
          <dt className="text-muted-foreground break-words">{label}</dt>
          <dd className="mt-0.5 text-xl font-semibold tracking-tight break-words tabular-nums">
            {value}
          </dd>
          {note && (
            <dd className="text-muted-foreground text-detail mt-0.5 break-words">
              {note}
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}
