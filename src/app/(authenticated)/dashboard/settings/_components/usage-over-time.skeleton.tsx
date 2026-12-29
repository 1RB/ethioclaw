import { Skeleton } from "~/components/ui/skeleton";

export function UsageOverTimeSkeleton() {
  return (
    <div>
      <div className="grid grid-cols-2 gap-x-4">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className="space-y-2 pb-1">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-6 w-14" />
          </div>
        ))}
      </div>
      <div className="mt-4 flex h-11 items-center pointer-fine:h-9">
        <Skeleton className="h-4 w-28" />
      </div>
    </div>
  );
}
