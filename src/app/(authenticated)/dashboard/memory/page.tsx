import { trpcServer, HydrateClient } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { requireInstance } from "../_components/require-instance";
import { AddMemoryForm } from "./_components/add-memory-form";
import { MemoryFrame } from "./_components/memory-frame";
import { MemoryList } from "./_components/memory-list";
import { MemoryListSkeleton } from "./_components/memory-list.skeleton";

export const metadata = { title: "Memory" };

export default async function Page() {
  await requireInstance();
  void trpcServer.api.trustclaw.getMemories.prefetchInfinite({ limit: 100 });

  return (
    <HydrateClient>
      <MemoryFrame>
        <ErrorBoundary>
          <AddMemoryForm />
          <HydrationGate fallback={<MemoryListSkeleton />}>
            <MemoryList />
          </HydrationGate>
        </ErrorBoundary>
      </MemoryFrame>
    </HydrateClient>
  );
}
