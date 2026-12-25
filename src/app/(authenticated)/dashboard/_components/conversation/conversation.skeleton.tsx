import { Skeleton } from "~/components/ui/skeleton";
import { ThreadSkeleton } from "./thread/thread.skeleton";

/** The same boxes as the real screen, so nothing moves when it arrives. */
export function ConversationSkeleton() {
  return (
    <div className="flex h-full flex-col">
      <div className="border-border pt-safe shrink-0 border-b">
        <div className="flex h-13 items-center gap-2.5 px-3 md:px-4">
          <Skeleton className="size-7 rounded-full" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      </div>
      <div className="mx-auto flex min-h-0 w-full max-w-[46rem] flex-1 flex-col justify-end overflow-hidden px-3 pb-3 md:px-4">
        <ThreadSkeleton />
      </div>
      <div className="pb-safe">
        <div className="mx-auto w-full max-w-[46rem] px-2 pt-1 pb-2 md:px-4 md:pb-4">
          <Skeleton className="h-11 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}
