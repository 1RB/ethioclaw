import { Skeleton } from "~/components/ui/skeleton";
import { AUTOMATIONS_GRID } from "./automations-grid";
import { BriefCardSkeleton } from "./brief-card.skeleton";
import { TaskListSkeleton } from "./task-list.skeleton";

export function AutomationsSkeleton() {
  return (
    <div className={AUTOMATIONS_GRID}>
      <BriefCardSkeleton />
      <Skeleton className="rounded-panel h-64 w-full @3xl:col-start-2 @3xl:row-span-2 @3xl:row-start-1" />
      <TaskListSkeleton />
    </div>
  );
}
