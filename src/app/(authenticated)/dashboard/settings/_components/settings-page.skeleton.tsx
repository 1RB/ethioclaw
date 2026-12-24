import { Skeleton } from "~/components/ui/skeleton";

export function SettingsPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading settings"
      className="divide-border divide-y"
    >
      {["h-32", "h-11", "h-11", "h-11"].map((height, i) => (
        <div key={i} className="py-6 first:pt-0">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="mt-1.5 h-4 w-4/5" />
          <Skeleton className={`rounded-control mt-3 w-full ${height}`} />
        </div>
      ))}
    </div>
  );
}
