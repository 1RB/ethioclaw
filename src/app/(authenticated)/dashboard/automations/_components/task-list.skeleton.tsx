import { Skeleton } from "~/components/ui/skeleton";

export function TaskListSkeleton() {
  return (
    <ul className="divide-border border-border divide-y border-t">
      {Array.from({ length: 3 }, (_, i) => (
        <li key={i} className="flex justify-between gap-4 py-4">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-4 w-2/5" />
          </div>
          <Skeleton className="h-5 w-8 rounded-full" />
        </li>
      ))}
    </ul>
  );
}
