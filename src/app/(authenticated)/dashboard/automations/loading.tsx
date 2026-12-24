import { Skeleton } from "~/components/ui/skeleton";
import { PageFrame } from "../_components/shell/page-frame";
import { BriefCardSkeleton } from "./_components/brief-card.skeleton";
import { TaskListSkeleton } from "./_components/task-list.skeleton";

export default function Loading() {
  return (
    <PageFrame
      title="Automations"
      description="Work your assistant does on a schedule, without being asked."
    >
      <div className="space-y-12">
        <BriefCardSkeleton />
        <Skeleton className="h-64 w-full" />
        <TaskListSkeleton />
      </div>
    </PageFrame>
  );
}
