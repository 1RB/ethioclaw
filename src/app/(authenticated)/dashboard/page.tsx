import moment from "moment";
import { trpcServer, HydrateClient } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { Home } from "./_components/home/home";
import { HomeSkeleton } from "./_components/home/home.skeleton";
import { OnboardingClient } from "./_components/onboarding/onboarding-client";
import { OnboardingSkeleton } from "./_components/onboarding/onboarding.skeleton";

export default async function Page() {
  const status = await trpcServer.api.trustclaw.getStatus();

  if (!status.hasInstance) {
    void trpcServer.api.trustclaw.getInstance.prefetch();

    return (
      <HydrateClient>
        <ErrorBoundary>
          <HydrationGate fallback={<OnboardingSkeleton />}>
            <OnboardingClient
              hasExistingInstance={status.hasInstance}
              hasOnboardingState={status.hasOnboardingState}
            />
          </HydrationGate>
        </ErrorBoundary>
      </HydrateClient>
    );
  }

  void trpcServer.api.assistant.getHome.prefetch();
  void trpcServer.api.assistant.listApprovals.prefetch();
  void trpcServer.api.assistant.listPanels.prefetch();

  return (
    <HydrateClient>
      <ErrorBoundary>
        <HydrationGate fallback={<HomeSkeleton />}><Home initialNow={moment().valueOf()} /></HydrationGate>
      </ErrorBoundary>
    </HydrateClient>
  );
}
