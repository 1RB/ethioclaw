"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { Onboarding } from "./onboarding";
import { OnboardingSkeleton } from "./onboarding.skeleton";

interface OnboardingClientProps {
  hasExistingInstance: boolean;
  hasOnboardingState: boolean;
}

export function OnboardingClient({
  hasExistingInstance,
  hasOnboardingState,
}: OnboardingClientProps) {
  const router = useRouter();
  const [finishing, startTransition] = useTransition();

  const { data, isLoading, error, refetch } =
    trpc.trustclaw.getInstance.useQuery(undefined, {
      enabled: hasOnboardingState,
    });

  if (hasOnboardingState && isLoading) {
    return <OnboardingSkeleton />;
  }

  if (hasOnboardingState && error && !data) {
    return (
      <ErrorDisplay
        message="Your saved setup couldn't be loaded."
        retryText="Try again"
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <Onboarding
      hasExistingInstance={hasExistingInstance}
      // After a delete the cache can still hold the old assistant's answers.
      savedState={hasOnboardingState ? (data?.onboardingState ?? null) : null}
      finishing={finishing}
      onComplete={() => startTransition(() => router.refresh())}
    />
  );
}
