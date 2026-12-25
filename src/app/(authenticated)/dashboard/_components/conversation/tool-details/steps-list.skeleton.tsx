import { Skeleton } from "~/components/ui/skeleton";

export function StepsListSkeleton() {
  return (
    <div className="space-y-5 py-2.5" role="status" aria-label="Loading steps">
      {["w-40", "w-56", "w-48"].map((width) => (
        <div key={width} className="flex items-center gap-3">
          <Skeleton className="size-4 rounded-full" />
          <Skeleton className={`h-4 ${width}`} />
        </div>
      ))}
    </div>
  );
}
