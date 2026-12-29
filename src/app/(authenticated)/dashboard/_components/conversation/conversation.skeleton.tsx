import { Skeleton } from "~/components/ui/skeleton";
import { ThreadSkeleton } from "./thread/thread.skeleton";

/** The same boxes as the real screen, so nothing moves when it arrives. */
export function ConversationSkeleton() {
  return (
    <div className="flex h-full flex-col">
      <div className="h-chat-header pt-safe shrink-0">
        <div className="mx-auto flex h-15 w-full max-w-[46rem] items-center justify-between px-2 md:px-4 lg:relative lg:top-1.5 lg:max-w-none lg:px-5">
          <Skeleton className="h-12 w-40 rounded-full" />
          <Skeleton className="h-12 w-44 rounded-full" />
        </div>
      </div>
      <div className="mx-auto flex min-h-0 w-full max-w-[46rem] flex-1 flex-col justify-end overflow-hidden px-3 pb-3 md:px-4">
        <ThreadSkeleton />
      </div>
      <div className="pb-safe">
        <div className="mx-auto w-full max-w-[46rem] px-2 pt-1 pb-2 md:px-4 md:pb-4">
          <div className="flex gap-2">
            <Skeleton className="size-11 rounded-full" />
            <Skeleton className="h-11 flex-1 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
