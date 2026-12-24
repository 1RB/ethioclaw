"use client";

import Link from "next/link";
import { trpc } from "~/clients/trpc";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { ErrorDisplay } from "~/components/core/error-display";
import { ApprovalSettings } from "./approval-settings";
import { DangerZone } from "./danger-zone";
import { ModelSettings } from "./model-settings";
import { SettingsPageSkeleton } from "./settings-page.skeleton";
import { TelegramSettings } from "./telegram-settings";
import { TimezoneSettings } from "./timezone-settings";
import { UsageSettings } from "./usage-settings";

export function SettingsPageClient() {
  const { data, isLoading, error, refetch } =
    trpc.trustclaw.getInstance.useQuery();

  if (isLoading) return <SettingsPageSkeleton />;
  if (error && !data) {
    return (
      <ErrorDisplay
        message="Your settings couldn't be loaded."
        retryText="Try again"
        onRetry={() => void refetch()}
      />
    );
  }

  const instance = data?.instance;
  if (!data || !instance) {
    return (
      <p className="text-muted-foreground text-sm">
        You don&apos;t have an assistant yet.{" "}
        <Link
          href="/dashboard"
          className="text-foreground underline underline-offset-4"
        >
          Set one up
        </Link>
      </p>
    );
  }

  return (
    <div className="divide-border divide-y">
      <ErrorBoundary>
        <ApprovalSettings currentMode={instance.approvalMode} />
      </ErrorBoundary>
      <ErrorBoundary>
        <ModelSettings currentModel={instance.anthropicModel} />
      </ErrorBoundary>
      <ErrorBoundary>
        <TimezoneSettings currentTimezone={data.timezone} />
      </ErrorBoundary>
      {data.telegramConfigured && (
        <ErrorBoundary>
          <TelegramSettings />
        </ErrorBoundary>
      )}
      <ErrorBoundary>
        <UsageSettings />
      </ErrorBoundary>
      <ErrorBoundary>
        <DangerZone />
      </ErrorBoundary>
    </div>
  );
}
