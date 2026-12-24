import { Skeleton } from "~/components/ui/skeleton";

export function AppsStepSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading apps"
      className="divide-border border-border divide-y border-y"
    >
      {["w-14", "w-16", "w-12"].map((width) => (
        <div key={width} className="flex items-center gap-3 py-3.5">
          <Skeleton className="size-7 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className={`h-4 ${width}`} />
            <Skeleton className="h-4 w-36" />
          </div>
          <Skeleton className="h-11 w-20" />
        </div>
      ))}
    </div>
  );
}
