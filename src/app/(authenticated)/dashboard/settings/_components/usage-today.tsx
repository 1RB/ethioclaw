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

  const { ownKeyReason } = data;
  const isFull = data.percent === 100;
  return (
    <div>
      <p id="usage-today" className="text-row font-medium tabular-nums">
        {data.percent}% of your limit used
      </p>
      <Progress
        value={data.percent}
        aria-labelledby="usage-today"
        className="mt-2"
      />
      <p className="text-muted-foreground text-detail mt-2">
        {ownKeyReason === "user" || (isFull && !ownKeyReason)
          ? "You've reached today's limit. "
          : ownKeyReason === "total" || data.reached === "total"
            ? "The service has reached its limit for everyone today. "
            : null}
        Starts again {data.startsAgain}.
        {ownKeyReason === "paused"
          ? " Our own access to Claude doesn't work right now, so your API key is used."
          : ownKeyReason && " Until then, your own API key is used."}
        {data.goesUpOn &&
          ` New accounts start with a smaller limit. Yours goes up on ${data.goesUpOn}.`}
      </p>
    </div>
  );
}
