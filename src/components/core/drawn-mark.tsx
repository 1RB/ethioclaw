import { cn } from "~/lib/utils";

const PATHS = { tick: "m4 12 5 5L20 6", dash: "M5 12h14" } as const;

interface DrawnMarkProps {
  mark: keyof typeof PATHS;
  /** Only in the moment it happens. One that was there before is simply there. */
  draws?: boolean;
  className?: string;
}

/** The tick for what was done and the dash for what was skipped, drawn from left to right. */
export function DrawnMark({ mark, draws = false, className }: DrawnMarkProps) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn(
        "size-4 shrink-0",
        draws && (mark === "tick" ? "animate-draw-tick" : "animate-draw-dash"),
        className,
      )}
    >
      <path d={PATHS[mark]} pathLength={1} />
    </svg>
  );
}
