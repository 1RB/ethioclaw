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
import { formatCount } from "./format-count";
import { SettingsSection } from "./settings-section";
import { UsageDailyTable } from "./usage-daily-table";
import { UsageToday } from "./usage-today";
import { UsageSettingsSkeleton } from "./usage-settings.skeleton";

const PERIODS = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

export function UsageSettings() {
  const [days, setDays] = useState("30");
  const { data, isLoading, error, refetch } = trpc.trustclaw.getUsage.useQuery(
    { days: Number(days) },
    { placeholderData: keepPreviousData },
  );

  const stats = data
    ? [
        { label: "Messages", value: data.totals.messages },
        { label: "Tool calls", value: data.totals.toolCalls },
        { label: "Input tokens", value: data.totals.inputTokens },
        { label: "Output tokens", value: data.totals.outputTokens },
        { label: "Cache read", value: data.totals.cacheReadTokens },
        { label: "Cache write", value: data.totals.cacheWriteTokens },
      ].filter((stat) => stat.value > 0 || !stat.label.startsWith("Cache"))
    : [];

  return (
    <SettingsSection
      title="Usage"
      description="What your assistant has used. Models are billed by tokens."
    >
      <UsageToday />
      <Select value={days} onValueChange={setDays}>
        <SelectTrigger
          aria-label="Period"
          className="h-11! w-40 pointer-fine:h-9!"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PERIODS.map((period) => (
            <SelectItem key={period.value} value={period.value}>
              {period.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isLoading ? (
        <UsageSettingsSkeleton />
      ) : error || !data ? (
        <ErrorDisplay
          message="Your usage couldn't be loaded."
          retryText="Try again"
          onRetry={() => void refetch()}
        />
      ) : data.daily.length === 0 ? (
        <p className="text-muted-foreground text-row mt-5">
          Nothing used in this period. Numbers appear after your first
          conversation.
        </p>
      ) : (
        <>
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 @xl:grid-cols-3">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt className="text-muted-foreground text-row">{stat.label}</dt>
                <dd className="mt-0.5 text-xl font-semibold tabular-nums">
                  {formatCount(stat.value)}
                </dd>
              </div>
            ))}
          </dl>
          <UsageDailyTable daily={data.daily} />
        </>
      )}
    </SettingsSection>
  );
}
