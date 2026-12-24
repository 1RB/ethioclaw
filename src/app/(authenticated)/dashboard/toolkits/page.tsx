import { trpcServer, HydrateClient } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { requireInstance } from "../_components/require-instance";
import { PageFrame } from "../_components/shell/page-frame";
import { ToolkitsClient } from "./_components/toolkits-client";
import { ToolkitsClientSkeleton } from "./_components/toolkits-client.skeleton";

export const metadata = { title: "Apps" };

export default async function Page() {
  await requireInstance();
  void trpcServer.api.toolkits.getToolkits.prefetchInfinite({ limit: 20 });
  void trpcServer.api.toolkits.getToolkits.prefetchInfinite({
    isConnected: true,
    limit: 20,
  });

  return (
    <HydrateClient>
      <PageFrame
        title="Apps"
        description="Connect the apps you want your assistant to work with."
      >
        <ErrorBoundary>
          <HydrationGate fallback={<ToolkitsClientSkeleton />}>
            <ToolkitsClient />
          </HydrationGate>
        </ErrorBoundary>
      </PageFrame>
    </HydrateClient>
  );
}
