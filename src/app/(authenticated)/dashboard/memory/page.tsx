import { trpcServer, HydrateClient } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { requireInstance } from "../_components/require-instance";
import { PageFrame } from "../_components/shell/page-frame";
import { AddMemoryForm } from "./_components/add-memory-form";
import { MemoryList } from "./_components/memory-list";
import { MemoryListSkeleton } from "./_components/memory-list.skeleton";

export const metadata = { title: "Memory" };

export default async function Page() {
  await requireInstance();
  void trpcServer.api.trustclaw.getMemories.prefetchInfinite({ limit: 100 });

  return (
    <HydrateClient>
      <PageFrame
        title="Memory"
        description="Facts your assistant keeps between conversations, so you don't have to repeat yourself."
      >
        <ErrorBoundary>
          <div className="space-y-10 @3xl:grid @3xl:grid-cols-[18rem_minmax(0,1fr)] @3xl:items-start @3xl:space-y-0 @3xl:gap-x-12">
            <AddMemoryForm />
            <HydrationGate fallback={<MemoryListSkeleton />}>
              <MemoryList />
            </HydrationGate>
          </div>
        </ErrorBoundary>
      </PageFrame>
    </HydrateClient>
  );
}
