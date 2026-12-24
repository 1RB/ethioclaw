import { trpcServer, HydrateClient } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { requireInstance } from "../_components/require-instance";
import { PageFrame } from "../_components/shell/page-frame";
import { AutomationsSkeleton } from "./_components/automations.skeleton";
import { BriefCard } from "./_components/brief-card";
import { getDailyCheck } from "./_components/get-daily-check";
import { NewAutomation } from "./_components/new-automation";
import { TaskList } from "./_components/task-list";

export const metadata = { title: "Automations" };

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
        <HydrationGate fallback={<AutomationsSkeleton />}>
          <div className="space-y-9">
            <ErrorBoundary>
              <BriefCard />
            </ErrorBoundary>
            <ErrorBoundary>
              <NewAutomation />
            </ErrorBoundary>
            <ErrorBoundary>
              <TaskList dailyCheck={getDailyCheck()} />
            </ErrorBoundary>
          </div>
        </HydrationGate>
      </PageFrame>
    </HydrateClient>
  );
}
