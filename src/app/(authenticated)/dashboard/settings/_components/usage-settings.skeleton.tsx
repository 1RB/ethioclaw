import { Skeleton } from "~/components/ui/skeleton";

export function UsageSettingsSkeleton() {
  return (
    <div className="mt-5 space-y-6">
      <div className="grid grid-cols-2 gap-x-4 gap-y-5 @xl:grid-cols-3">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-6 w-14" />
          </div>
        ))}
      </div>
      <Skeleton className="h-48 w-full" />
    </div>
  );
}
