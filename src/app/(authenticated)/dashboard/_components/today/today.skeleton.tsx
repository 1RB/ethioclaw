import { Skeleton } from "~/components/ui/skeleton";

export function TodaySkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-5">
      {["w-4/5", "w-3/5", "w-2/3"].map((width) => (
        <div key={width} className="flex h-8 items-center gap-4">
          <Skeleton className="h-4 w-16 shrink-0" />
          <Skeleton className={`h-4 ${width}`} />
        </div>
      ))}
    </div>
  );
}
