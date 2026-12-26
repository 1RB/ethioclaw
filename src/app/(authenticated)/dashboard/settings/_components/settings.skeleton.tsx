import { Skeleton } from "~/components/ui/skeleton";

export function SettingsSkeleton() {
  return (
    <div role="status" aria-label="Loading settings">
      <div className="space-y-3">
        <Skeleton className="h-7 w-11/12" />
        <Skeleton className="h-7 w-4/5" />
        <Skeleton className="h-7 w-3/5" />
      </div>
      <div className="mt-12 space-y-7">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-3/5" />
      </div>
    </div>
  );
}
