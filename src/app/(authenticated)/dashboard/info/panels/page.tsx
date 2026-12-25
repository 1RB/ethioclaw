import { HydrateClient, trpcServer } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { PanelsSkeleton } from "../../_components/panel/panels.skeleton";
import { requireInstance } from "../../_components/require-instance";
import { PageFrame } from "../../_components/shell/page-frame";
import { PanelsClient } from "./_components/panels-client";

export const metadata = { title: "Panels" };

export default async function Page() {
  await requireInstance();
  void trpcServer.api.assistant.listPanels.prefetch();

  return (
    <HydrateClient>
      <PageFrame
        title="Panels"
        description="Trackers, lists and tables your assistant builds and keeps up to date."
      >
        <ErrorBoundary>
          <HydrationGate fallback={<PanelsSkeleton />}>
            <PanelsClient />
          </HydrationGate>
        </ErrorBoundary>
      </PageFrame>
    </HydrateClient>
  );
}
