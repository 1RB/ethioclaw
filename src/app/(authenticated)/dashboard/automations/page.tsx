import { trpcServer, HydrateClient } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { requireInstance } from "../_components/require-instance";
import { PageFrame } from "../_components/shell/page-frame";
import { BriefCard } from "./_components/brief-card";
import { BriefCardSkeleton } from "./_components/brief-card.skeleton";
import { NewAutomation } from "./_components/new-automation";
import { TaskList } from "./_components/task-list";
import { TaskListSkeleton } from "./_components/task-list.skeleton";

export default async function Page() {
  await requireInstance();
  void trpcServer.api.assistant.getBriefSchedule.prefetch();
  void trpcServer.api.trustclaw.getInstance.prefetch();
  void trpcServer.api.trustclaw.getCronJobs.prefetchInfinite({ limit: 100 });

  return (
    <HydrateClient>
      <PageFrame
        title="Automations"
        description="Work your assistant does on a schedule, without being asked."
      >
        <div className="space-y-12">
          <ErrorBoundary>
            <HydrationGate fallback={<BriefCardSkeleton />}><BriefCard /></HydrationGate>
          </ErrorBoundary>
          <ErrorBoundary>
            <NewAutomation />
          </ErrorBoundary>
          <ErrorBoundary>
            <HydrationGate fallback={<TaskListSkeleton />}><TaskList /></HydrationGate>
          </ErrorBoundary>
        </div>
      </PageFrame>
    </HydrateClient>
  );
}
