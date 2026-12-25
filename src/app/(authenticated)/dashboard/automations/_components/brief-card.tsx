"use client";

import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { useDeviceTimezone } from "../../settings/_components/use-device-timezone";
import { BriefForm } from "./brief-form";
import { BriefCardSkeleton } from "./brief-card.skeleton";

export function BriefCard() {
  const deviceTimezone = useDeviceTimezone();
  const brief = trpc.assistant.getBriefSchedule.useQuery();
  const instance = trpc.trustclaw.getInstance.useQuery();

  if (brief.isLoading || instance.isLoading || !deviceTimezone) {
    return <BriefCardSkeleton />;
  }
  if (!brief.data) {
    return (
      <ErrorDisplay
        message="Your morning brief settings couldn't be loaded."
        retryText="Try again"
        onRetry={() => void brief.refetch()}
      />
    );
  }

  // UTC is the account default, so it means "never chosen".
  const saved = instance.data?.timezone;
  const fallback = saved && saved !== "UTC" ? saved : deviceTimezone;

  return (
    <BriefForm
      schedule={{
        ...brief.data,
        timezone: brief.data.timezone ?? fallback,
      }}
    />
  );
}
