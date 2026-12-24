import { Skeleton } from "~/components/ui/skeleton";

export function BriefCardSkeleton() {
  return (
    <div className="border-border space-y-5 border-y py-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-4/5" />
        </div>
        <Skeleton className="h-5 w-8 rounded-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    </div>
  );
}
