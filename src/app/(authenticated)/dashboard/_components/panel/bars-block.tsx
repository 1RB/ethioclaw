import type { PanelBlock } from "~/server/api/routers/trustclaw/agent/tools/panel-save.schema";
import { formatNumber } from "./format-number";

type BarsBlockProps = Pick<
  Extract<PanelBlock, { type: "bars" }>,
  "items" | "unit"
>;

export function BarsBlock({ items, unit }: BarsBlockProps) {
  const max = Math.max(...items.map((item) => item.value));

  return (
    <ul className="space-y-3">
      {items.map(({ label, value }, i) => (
        <li key={`${i}-${label}`}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="min-w-0 break-words">{label}</span>
            <span className="text-muted-foreground shrink-0 tabular-nums">
              {formatNumber(value, unit)}
            </span>
          </div>
          <div
            aria-hidden
            className="bg-secondary mt-1.5 h-1.5 overflow-hidden rounded-full"
          >
            <div
              className="bg-foreground h-full rounded-full"
              style={{ width: `${max > 0 ? (value / max) * 100 : 0}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
