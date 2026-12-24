import { Check } from "lucide-react";
import { cn } from "~/lib/utils";

const RUNS = [
  { text: "Monday, stretching", done: true },
  { text: "Wednesday, 8 km steady", done: false },
  { text: "Sunday, 14 km long", done: false },
] as const;

export function PreviewPanel() {
  return (
    <div>
      <p className="font-semibold">Half marathon plan</p>
      <div className="mt-3 flex justify-between text-sm">
        <p>Week</p>
        <p className="text-muted-foreground tabular-nums">6 of 12</p>
      </div>
      <div className="bg-secondary mt-2 h-1.5 overflow-hidden rounded-full">
        <div className="bg-primary h-full w-1/2 rounded-full" />
      </div>
      <div className="mt-4 space-y-2.5 text-sm">
        {RUNS.map(({ text, done }) => (
          <div key={text} className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-4 items-center justify-center rounded-[4px] border",
                done
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input",
              )}
            >
              {done && <Check className="size-3" />}
            </span>
            <span className={cn(done && "text-muted-foreground line-through")}>
              {text}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
