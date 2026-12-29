import type { ReactNode } from "react";
import { cn } from "~/lib/utils";

interface TaskTitleProps {
  time: ReactNode;
  name: string;
  isOff?: boolean;
  hasFailed?: boolean;
  /** The open row shows the name in full by itself, so it stays short here. */
  isLong?: boolean;
}

export function TaskTitle({
  time,
  name,
  isOff,
  hasFailed,
  isLong,
}: TaskTitleProps) {
  return (
    <>
      <span
        className={cn(
          "line-clamp-2 break-words",
          isOff && "text-muted-foreground",
          !isLong && "group-data-[state=open]:line-clamp-none",
        )}
      >
        {name}
      </span>
      <span className="text-muted-foreground text-detail block tabular-nums empty:hidden">
        {time}
        {hasFailed && (
          <span className="text-destructive group-data-[state=open]:hidden">
            {time && " · "}
            The last run failed
          </span>
        )}
      </span>
    </>
  );
}
