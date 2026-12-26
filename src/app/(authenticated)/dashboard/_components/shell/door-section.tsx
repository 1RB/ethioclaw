import { useId } from "react";
import { ErrorBoundary } from "~/components/core/error-boundary";

interface DoorSectionProps {
  title: string;
  count?: number;
  children: React.ReactNode;
}

/** A named part of a door. If it breaks, the others stay. */
export function DoorSection({ title, count, children }: DoorSectionProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      // Not every device has all of it
      className="not-has-[h2~*]:hidden"
    >
      <h2
        id={headingId}
        className="text-muted-foreground text-detail mb-1 font-normal tracking-normal"
      >
        {title}
        {count !== undefined && (
          <span className="ml-1.5 tabular-nums">{count}</span>
        )}
      </h2>
      <ErrorBoundary>{children}</ErrorBoundary>
    </section>
  );
}
