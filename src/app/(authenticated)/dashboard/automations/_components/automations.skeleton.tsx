import { Skeleton } from "~/components/ui/skeleton";
import { BriefCardSkeleton } from "./brief-card.skeleton";
import { TaskListSkeleton } from "./task-list.skeleton";

export function AutomationsSkeleton() {
  return (
    <div className="space-y-12">
      <BriefCardSkeleton />
      <Skeleton className="h-64 w-full" />
      <TaskListSkeleton />
    </div>
  );
}
