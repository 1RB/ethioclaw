import { Skeleton } from "~/components/ui/skeleton";

export function BriefScheduleSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="h-10 w-full" />
      <div className="mt-5 grid gap-4 @xl:grid-cols-[10rem_1fr]">
        {["time", "timezone"].map((field) => (
          <div key={field} className="space-y-2">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="rounded-control h-11 w-full" />
          </div>
        ))}
      </div>
      <div className="mt-3 flex h-11 items-center">
        <Skeleton className="h-4 w-32" />
      </div>
    </div>
  );
}
