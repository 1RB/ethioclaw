import { Check, Circle } from "lucide-react";
import { cn } from "~/lib/utils";

interface TaskMarkProps {
  isDone: boolean;
  /** The colour of one that isn't done. */
  className?: string;
}

/** Before an item of a task list, in the place of its bullet. Nothing to tick. */
export function TaskMark({ isDone, className }: TaskMarkProps) {
  const Icon = isDone ? Check : Circle;
  return (
    <>
      <Icon
        aria-hidden
        className={cn("absolute left-0 mt-[3px] size-4", !isDone && className)}
      />
      <span className="sr-only">{isDone ? "Done: " : "Not done: "}</span>
    </>
  );
}
