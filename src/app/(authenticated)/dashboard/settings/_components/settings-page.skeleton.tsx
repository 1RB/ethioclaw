import { Skeleton } from "~/components/ui/skeleton";

export function SettingsPageSkeleton() {
  return (
    <div className="divide-border divide-y">
      {Array.from({ length: 4 }, (_, i) => (
        <div
          key={i}
          className="grid gap-4 py-8 first:pt-0 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10"
        >
          <div className="space-y-2">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-4 w-full max-w-52" />
          </div>
          <div className="space-y-3">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-9 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}
