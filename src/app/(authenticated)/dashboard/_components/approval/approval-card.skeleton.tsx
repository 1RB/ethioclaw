import { Skeleton } from "~/components/ui/skeleton";
import { cn } from "~/lib/utils";

/** `hasCat` leaves the room it needs, so that nothing moves once it comes. */
export function ApprovalCardSkeleton({ hasCat = false }) {
  return (
    <div
      className={cn(
        "border-border rounded-panel w-full border p-4",
        hasCat && "mt-[calc(42*var(--cat-px)-1px)] pt-6",
      )}
    >
      <Skeleton className="h-4.5 w-20" />
      <Skeleton className="mt-2 h-5 w-3/5" />
      <Skeleton className="mt-4 h-20 w-full" />
      <Skeleton className="rounded-control mt-4 h-11 w-full" />
    </div>
  );
}
