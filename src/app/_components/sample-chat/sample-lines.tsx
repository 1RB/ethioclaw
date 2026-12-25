import { RotateCcw } from "lucide-react";
import { Button } from "~/components/ui/button";
import { type LineId, LINES } from "./sample-script";

interface SampleLinesProps {
  lines: LineId[];
  isOver: boolean;
  onSend: (line: LineId) => void;
  onRestart: () => void;
}

/** What can be said next. There is no field here: the real one is at the top of the page. */
export function SampleLines({
  lines,
  isOver,
  onSend,
  onRestart,
}: SampleLinesProps) {
  return (
    <div
      role="group"
      aria-label="Messages to send in the sample"
      className="flex h-29 shrink-0 flex-wrap content-end items-center justify-end gap-2 px-3 pb-3 sm:h-17 md:px-5 md:pb-5"
    >
      {isOver ? (
        <>
          <Button
            variant="ghost"
            className="h-11 rounded-full px-[1em] text-[1em]"
            onClick={onRestart}
          >
            <RotateCcw aria-hidden />
            Again
          </Button>
          <Button
            asChild
            className="h-11 rounded-full px-[1em] text-[1em] shadow-none"
          >
            <a href="#message">Now write your own</a>
          </Button>
        </>
      ) : (
        lines.slice(0, 2).map((line) => (
          <button
            key={line}
            type="button"
            onClick={() => onSend(line)}
            className="press border-foreground/40 hover:bg-accent focus-visible:ring-ring min-h-11 max-w-full rounded-[1.375rem] border border-dashed px-[0.9em] outline-none focus-visible:ring-2 starting:opacity-0"
          >
            <span className="sr-only">Send: </span>
            {LINES[line]}
          </button>
        ))
      )}
    </div>
  );
}
