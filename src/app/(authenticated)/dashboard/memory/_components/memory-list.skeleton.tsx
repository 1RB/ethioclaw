import { Skeleton } from "~/components/ui/skeleton";

export function MemoryListSkeleton() {
  return (
    <div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-11 w-full sm:h-9 sm:w-64" />
      </div>
      <ul className="divide-border border-border divide-y border-t">
        {Array.from({ length: 5 }, (_, i) => (
          <li key={i} className="space-y-2 py-4">
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-3 w-24" />
          </li>
        ))}
      </ul>
    </div>
  );
}
