import { Skeleton } from "~/components/ui/skeleton";

export function ActivityListSkeleton() {
  return (
    <div>
      <Skeleton className="mb-6 h-11 w-56 pointer-fine:h-9" />
      <Skeleton className="mb-3 h-5 w-20" />
      <ul className="divide-border border-border divide-y border-t">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex justify-between gap-4 py-3">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="h-4 w-12" />
          </li>
        ))}
      </ul>
    </div>
  );
}
