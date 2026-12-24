import { Skeleton } from "~/components/ui/skeleton";
import { PageFrame } from "../_components/shell/page-frame";
import { MemoryListSkeleton } from "./_components/memory-list.skeleton";

export default function Loading() {
  return (
    <PageFrame
      title="Memory"
      description="Facts your assistant keeps between conversations, so you don't have to repeat yourself."
    >
      <div className="space-y-10">
        <Skeleton className="h-36 w-full" />
        <MemoryListSkeleton />
      </div>
    </PageFrame>
  );
}
