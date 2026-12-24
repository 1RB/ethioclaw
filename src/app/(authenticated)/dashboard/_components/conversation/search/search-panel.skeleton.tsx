import { Skeleton } from "~/components/ui/skeleton";

export function SearchPanelSkeleton() {
  return (
    <div className="space-y-1">
      {["first", "second", "third"].map((key) => (
        <div key={key} className="flex h-15 flex-col justify-center gap-2 px-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      ))}
    </div>
  );
}
