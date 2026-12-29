"use client";

import { useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { SettingsSection } from "./settings-section";
import { TokenDetails } from "./token-details";
import { UsageOverTimeSkeleton } from "./usage-over-time.skeleton";
import { UsageStats } from "./usage-stats";

const PERIODS = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

export function UsageOverTime() {
  const [days, setDays] = useState("30");
  const { data, isLoading, error, refetch } = trpc.trustclaw.getUsage.useQuery(
    { days: Number(days) },
    { placeholderData: keepPreviousData },
  );

  return (
    <SettingsSection title="Over time">
      <Select value={days} onValueChange={setDays}>
        <SelectTrigger
          aria-label="Period"
          className="h-11! w-40 pointer-fine:h-9!"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PERIODS.map((period) => (
            <SelectItem
              key={period.value}
              value={period.value}
              className="min-h-11 pointer-fine:min-h-9"
            >
              {period.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="mt-5">
        {isLoading ? (
          <UsageOverTimeSkeleton />
        ) : error || !data ? (
          <ErrorDisplay
            message="Your usage couldn't be loaded."
            retryText="Try again"
            onRetry={() => void refetch()}
          />
        ) : data.daily.length === 0 ? (
          <p className="text-muted-foreground text-row">
            Nothing used in this period.
          </p>
        ) : (
          <>
            <UsageStats
              stats={[
                { label: "Messages", value: data.totals.messages },
                { label: "Steps", value: data.totals.toolCalls },
              ]}
            />
            <TokenDetails usage={data} />
          </>
        )}
      </div>
    </SettingsSection>
  );
}
