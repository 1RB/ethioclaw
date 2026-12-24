import { Skeleton } from "~/components/ui/skeleton";

export function PanelsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading panels"
      className="grid gap-4 @xl:grid-cols-2"
    >
      <Skeleton className="rounded-panel h-48" />
      <Skeleton className="rounded-panel h-48" />
    </div>
  );
}
