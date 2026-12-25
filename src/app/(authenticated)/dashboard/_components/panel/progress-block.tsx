import type { PanelBlock } from "~/server/api/routers/trustclaw/agent/tools/panel-save.schema";
import { Progress } from "~/components/ui/progress";
import { formatNumber } from "./format-number";

type ProgressBlockProps = Omit<
  Extract<PanelBlock, { type: "progress" }>,
  "type"
>;

export function ProgressBlock({ label, value, max }: ProgressBlockProps) {
  const percent = Math.min(100, (value / max) * 100);
  const amount = `${formatNumber(value)} of ${formatNumber(max)}`;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <span className="min-w-0 break-words">{label}</span>
        <span className="text-muted-foreground shrink-0 tabular-nums">
          {amount}
        </span>
      </div>
      <Progress
        value={percent}
        aria-label={label}
        aria-valuenow={Math.round(percent)}
        aria-valuetext={amount}
        className="bg-secondary mt-2 h-1.5"
      />
    </div>
  );
}
