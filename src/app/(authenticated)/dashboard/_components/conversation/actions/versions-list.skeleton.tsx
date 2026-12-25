import { Skeleton } from "~/components/ui/skeleton";

export function VersionsListSkeleton() {
  return (
    <div className="space-y-6">
      {["first", "second"].map((key) => (
        <div key={key} className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-5 w-3/4" />
        </div>
      ))}
    </div>
  );
}
