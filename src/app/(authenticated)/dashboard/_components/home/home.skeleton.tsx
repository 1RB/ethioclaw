import { Skeleton } from "~/components/ui/skeleton";

export function HomeSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-4 py-8 md:px-8 md:py-12">
        <Skeleton className="h-7 w-56 md:h-9" />
        <Skeleton className="mt-2 h-5 w-40" />
        <Skeleton className="mt-8 h-36 w-full rounded-2xl" />
        <Skeleton className="mt-16 h-4 w-28" />
        <Skeleton className="mt-6 h-7 w-4/5" />
        <div className="mt-8 space-y-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </div>
    </div>
  );
}
