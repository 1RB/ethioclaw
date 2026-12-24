import { Skeleton } from "~/components/ui/skeleton";

export function OnboardingSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading setup"
      className="mx-auto w-full max-w-md px-5 py-10 md:py-20"
    >
      <Skeleton className="size-7" />
      <Skeleton className="mt-10 h-8 w-64" />
      <Skeleton className="mt-3 h-5 w-full" />
      <Skeleton className="mt-10 h-4 w-12" />
      <Skeleton className="mt-2 h-11 w-full" />
      <Skeleton className="mt-10 h-4 w-24" />
      <div className="mt-3 space-y-3">
        {["style-1", "style-2", "style-3", "style-4"].map((key) => (
          <Skeleton key={key} className="h-14 w-full" />
        ))}
      </div>
      <Skeleton className="mt-8 h-11 w-full" />
    </div>
  );
}
