"use client";

import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { Progress } from "~/components/ui/progress";
import { UsageTodaySkeleton } from "./usage-today.skeleton";

/** How much of the day's limit is used, in percent and never in money. */
export function UsageToday() {
  const { data, isLoading, error, refetch } =
    trpc.trustclaw.getTodayUsage.useQuery(undefined, {
      refetchOnMount: "always",
    });

  if (isLoading) return <UsageTodaySkeleton />;
  if (error || !data) {
    return (
      <ErrorDisplay
        message="Today's use couldn't be loaded."
        retryText="Try again"
        onRetry={() => void refetch()}
      />
    );
  }

  const isFull = data.percent === 100;
  return (
    <div className="mb-6">
      <div className="text-row flex items-baseline justify-between gap-4">
        <span id="usage-today">Today&apos;s limit</span>
        <span className="font-medium tabular-nums">{data.percent}% used</span>
      </div>
      <Progress
        value={data.percent}
        aria-labelledby="usage-today"
        className="mt-2"
      />
      <p className="text-muted-foreground text-detail mt-2">
        {isFull && "You've reached today's limit. "}
        {data.reached === "total" &&
          "The service has reached its limit for everyone today. "}
        Starts again {data.startsAgain}.
        {data.goesUpOn &&
          ` New accounts start with a smaller limit. Yours goes up on ${data.goesUpOn}.`}
      </p>
    </div>
  );
}
