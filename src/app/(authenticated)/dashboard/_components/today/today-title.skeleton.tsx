import { Skeleton } from "~/components/ui/skeleton";

export function TodayTitleSkeleton() {
  return (
    <>
      <h1 className="sr-only">Today</h1>
      <Skeleton className="h-5 w-40" />
      <Skeleton className="mt-1 h-8 w-4/5" />
      <div className="mt-2 flex h-11 items-center">
        <Skeleton className="h-3 w-44" />
      </div>
    </>
  );
}
