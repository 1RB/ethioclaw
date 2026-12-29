import { Skeleton } from "~/components/ui/skeleton";
import { MemoryFrame } from "./_components/memory-frame";
import { MemoryListSkeleton } from "./_components/memory-list.skeleton";

export default function Loading() {
  return (
    <MemoryFrame>
      <Skeleton className="rounded-panel h-19 w-full pointer-fine:h-17" />
      <MemoryListSkeleton />
    </MemoryFrame>
  );
}
