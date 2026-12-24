import { Skeleton } from "~/components/ui/skeleton";

export function EthioClawChatSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="mx-auto flex min-h-0 w-full max-w-[46rem] flex-1 flex-col justify-end gap-8 px-4 pb-6 md:px-6">
        <Skeleton className="h-11 w-48 self-end rounded-2xl" />
        <div className="space-y-3">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-5/6" />
        </div>
        <Skeleton className="h-11 w-64 max-w-[85%] self-end rounded-2xl" />
        <div className="space-y-3">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-[46rem] shrink-0 px-3 pb-3 md:px-6 md:pb-6">
        <Skeleton className="h-28 rounded-2xl" />
      </div>
    </div>
  );
}
