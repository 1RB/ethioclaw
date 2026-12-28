import type { ReactNode } from "react";
import { cn } from "~/lib/utils";

interface TaskTitleProps {
  time: ReactNode;
  name: string;
  isOff?: boolean;
  hasFailed?: boolean;
}

export function TaskTitle({ time, name, isOff, hasFailed }: TaskTitleProps) {
  return (
    <span className="grid grid-cols-[5.25rem_minmax(0,1fr)] items-baseline gap-x-3">
      <span className="text-muted-foreground text-detail tabular-nums">
        {time}
      </span>
      <span className={cn(isOff && "text-muted-foreground")}>
        <span className="line-clamp-2 break-words">{name}</span>
        {hasFailed && (
          <span className="text-destructive text-detail block">
            The last run failed
          </span>
        )}
      </span>
    </span>
  );
}
