import { cn } from "~/lib/utils";

/** Rows on one rounded surface, as in phone settings. */
export function GroupedList({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      className={cn(
        "bg-muted divide-border rounded-panel divide-y overflow-hidden",
        className,
      )}
      {...props}
    />
  );
}
