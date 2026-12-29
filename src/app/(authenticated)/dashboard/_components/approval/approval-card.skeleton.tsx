import { Skeleton } from "~/components/ui/skeleton";

interface ApprovalCardSkeletonProps {
  /** Then only two lines of it are left. */
  isDecided: boolean;
}

export function ApprovalCardSkeleton({ isDecided }: ApprovalCardSkeletonProps) {
  if (isDecided) {
    return (
      <div className="border-border bg-card rounded-panel flex w-full gap-2.5 border px-4 py-3">
        <Skeleton className="size-4.5 shrink-0" />
        <div className="flex-1 space-y-2 py-0.5">
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="h-3.5 w-3/5" />
        </div>
      </div>
    );
  }
  return (
    <div className="border-border bg-card rounded-panel @container w-full border p-4">
      <Skeleton className="h-4.5 w-20" />
      <Skeleton className="mt-2 h-5 w-3/5" />
      <Skeleton className="mt-4 h-20 w-full" />
      <Skeleton className="rounded-control mt-4 h-11 w-full @md:w-36" />
    </div>
  );
}
