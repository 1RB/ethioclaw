import { Skeleton } from "~/components/ui/skeleton";

export function UsageTodaySkeleton() {
  return (
    <div>
      <Skeleton className="h-5 w-40" />
      <Skeleton className="mt-2 h-2 w-full rounded-full" />
      <Skeleton className="mt-2 h-4 w-48" />
    </div>
  );
}
