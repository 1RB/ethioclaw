import { Skeleton } from "~/components/ui/skeleton";

export function ApprovalCardSkeleton() {
  return (
    <div className="border-border rounded-panel w-full border p-4">
      <Skeleton className="h-4.5 w-20" />
      <Skeleton className="mt-2 h-5 w-3/5" />
      <Skeleton className="mt-4 h-20 w-full" />
      <Skeleton className="rounded-control mt-4 h-11 w-full" />
    </div>
  );
}
