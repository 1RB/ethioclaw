import { Skeleton } from "~/components/ui/skeleton";

export function UsageTodaySkeleton() {
  return (
    <div className="mb-6">
      <div className="flex justify-between">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-5 w-16" />
      </div>
      <Skeleton className="mt-2 h-2 w-full rounded-full" />
      <Skeleton className="mt-2 h-4 w-48" />
    </div>
  );
}
