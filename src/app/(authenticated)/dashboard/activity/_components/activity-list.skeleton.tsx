import { Skeleton } from "~/components/ui/skeleton";

export function ActivityListSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="rounded-control mb-6 h-12.5 w-40 pointer-fine:h-9" />
      <Skeleton className="mb-1 h-4.5 w-20" />
      {["w-2/5", "w-3/5", "w-1/2", "w-2/3", "w-2/5", "w-1/2"].map(
        (width, index) => (
          <div key={index} className="space-y-2 py-2.5">
            <div className="flex items-center justify-between gap-4">
              <Skeleton className={`h-4 ${width}`} />
              <Skeleton className="h-3 w-14" />
            </div>
            <Skeleton className="h-3 w-4/5" />
          </div>
        ),
      )}
    </div>
  );
}
