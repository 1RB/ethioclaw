import { Skeleton } from "~/components/ui/skeleton";

export function SearchResultsSkeleton() {
  return (
    <div className="space-y-0.5">
      {["first", "second", "third"].map((key) => (
        <div key={key} className="flex h-17 items-center gap-3 px-3">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}
