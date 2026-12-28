import { Skeleton } from "~/components/ui/skeleton";

export function BriefScheduleSkeleton() {
  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <Skeleton className="h-10 flex-1" />
        <Skeleton className="h-5 w-8 rounded-full" />
      </div>
      <div className="grid gap-4 @xl:grid-cols-[10rem_1fr]">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    </div>
  );
}
