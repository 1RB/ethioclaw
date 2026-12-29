import { ArrowDown } from "lucide-react";

interface JumpButtonProps {
  newCount: number;
  onClick: () => void;
}

/** Back to the end of the thread, and how much came in there meanwhile. */
export function JumpButton({ newCount, onClick }: JumpButtonProps) {
  return (
    <button
      type="button"
      aria-label={
        newCount > 0 ? `Go to the end, ${newCount} new` : "Go to the end"
      }
      onClick={onClick}
      className="press glass bg-popover text-foreground focus-visible:ring-ring pointer-events-auto relative flex size-11 shrink-0 items-center justify-center rounded-full backdrop-filter-none transition-[opacity,scale] duration-150 outline-none focus-visible:ring-2 starting:scale-90 starting:opacity-0"
    >
      <ArrowDown className="size-5" />
      {newCount > 0 && (
        <span className="bg-signal text-signal-foreground text-label absolute -top-1.5 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 tabular-nums">
          {newCount > 99 ? "99+" : newCount}
        </span>
      )}
    </button>
  );
}
