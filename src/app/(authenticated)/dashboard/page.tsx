import { trpcServer, HydrateClient } from "~/clients/trpc/server";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { HydrationGate } from "~/components/core/hydration-gate";
import { OnboardingClient } from "./_components/onboarding/onboarding-client";
import { OnboardingSkeleton } from "./_components/onboarding/onboarding.skeleton";

export const metadata = { title: { absolute: "EthioClaw" } };

/** Only onboarding. With an assistant, the layout shows the conversation. */
export default async function Page() {
  const status = await trpcServer.api.trustclaw.getStatus();
  if (status.hasInstance) return null;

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
