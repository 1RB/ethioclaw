import { Skeleton } from "~/components/ui/skeleton";

export function PanelsSkeleton() {
  return (
    <div role="status" aria-label="Loading panels" className="grid gap-4 sm:grid-cols-2">
      <Skeleton className="h-48 rounded-xl" />
      <Skeleton className="h-48 rounded-xl" />
    </div>
  );
}
