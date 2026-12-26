import { trpcServer, HydrateClient } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { requireInstance } from "../_components/require-instance";
import { PageFrame } from "../_components/shell/page-frame";
import { SettingsPageClient } from "./_components/settings-page-client";
import { SettingsPageSkeleton } from "./_components/settings-page.skeleton";

export const metadata = { title: "Settings" };

export default async function Page() {
  await requireInstance();
  void trpcServer.api.trustclaw.getUsage.prefetch({ days: 30 });
  void trpcServer.api.trustclaw.getTodayUsage.prefetch();
  await Promise.all([
    trpcServer.api.trustclaw.getInstance.prefetch(),
    trpcServer.api.assistant.listSavedLogins.prefetch(),
  ]);

  return (
    <HydrateClient>
      <PageFrame title="Settings">
        <ErrorBoundary>
          <HydrationGate fallback={<SettingsPageSkeleton />}>
            <SettingsPageClient />
          </HydrationGate>
        </ErrorBoundary>
      </PageFrame>
    </HydrateClient>
  );
}
