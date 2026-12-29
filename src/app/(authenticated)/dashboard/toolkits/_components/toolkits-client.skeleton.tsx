import { Skeleton } from "~/components/ui/skeleton";
import { ToolkitListSkeleton } from "./toolkit-list.skeleton";

export function ToolkitsClientSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="rounded-control h-11 w-full pointer-fine:h-9" />
      <ToolkitListSkeleton />
    </div>
  );
}
