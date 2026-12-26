import { trpcServer, HydrateClient } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { requireInstance } from "../_components/require-instance";
import { PageFrame } from "../_components/shell/page-frame";
import { ActivityList } from "./_components/activity-list";
import { ActivityListSkeleton } from "./_components/activity-list.skeleton";

export const metadata = { title: "Everything it did" };

export default async function Page() {
  await requireInstance();
  void trpcServer.api.assistant.getActivity.prefetchInfinite({ limit: 40 });
  void trpcServer.api.assistant.listApprovals.prefetch();

  return (
    <HydrateClient>
      <PageFrame
        title="Everything it did"
        description="What your assistant has done, and how it went."
      >
        <ErrorBoundary>
          <HydrationGate fallback={<ActivityListSkeleton />}>
            <ActivityList />
          </HydrationGate>
        </ErrorBoundary>
      </PageFrame>
    </HydrateClient>
  );
}
