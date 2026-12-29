import { Skeleton } from "~/components/ui/skeleton";

export function SettingsSkeleton() {
  return (
    <div role="status" aria-label="Loading settings" className="space-y-8">
      <Skeleton className="rounded-panel h-24 w-full" />
      <Skeleton className="rounded-panel h-48 w-full" />
    </div>
  );
}
