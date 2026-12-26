import { Skeleton } from "~/components/ui/skeleton";

export function SettingsPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading settings"
      className="divide-border divide-y"
    >
      {["h-56", "h-32", "h-11", "h-11"].map((height, i) => (
        <div
          key={i}
          className="py-6 first:pt-0 @3xl:grid @3xl:grid-cols-[16rem_minmax(0,1fr)] @3xl:gap-x-12 @3xl:py-8"
        >
          <div>
            <Skeleton className="h-5 w-28" />
            <Skeleton className="mt-1.5 h-4 w-4/5" />
          </div>
          <Skeleton
            className={`rounded-control mt-3 w-full @3xl:mt-0 ${height}`}
          />
        </div>
      ))}
    </div>
  );
}
