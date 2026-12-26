"use client";

import Link from "next/link";
import { trpc } from "~/clients/trpc";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { ErrorDisplay } from "~/components/core/error-display";
import { getAssistantName } from "~/lib/greeting";
import { NotificationSettings } from "../../_components/notifications/notification-settings";
import { LogOutButton } from "../../_components/shell/log-out-button";
import { AdvancedSettings } from "./advanced-settings";
import { AppearanceSettings } from "./appearance-settings";
import { ApprovalSettings } from "./approval-settings";
import { IdentitySettings } from "./identity-settings";
import { SavedLoginsSettings } from "./saved-logins-settings";
import { SettingsPageSkeleton } from "./settings-page.skeleton";
import { TelegramSettings } from "./telegram-settings";
import { TimezoneSettings } from "./timezone-settings";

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
      <p className="text-muted-foreground text-row">
        You don&apos;t have an assistant yet.{" "}
        <Link
          href="/dashboard"
          className="text-foreground underline underline-offset-4"
        >
          Start again
        </Link>
      </p>
    );
  }

  return (
    <>
      <div className="divide-border divide-y">
        <ErrorBoundary>
          <IdentitySettings
            name={getAssistantName(data.onboardingState?.name)}
            writingStyle={data.onboardingState?.writingStyle ?? null}
            customStyle={data.onboardingState?.customStyle ?? null}
            hasOwnPersonality={instance.soulPrompt !== null}
          />
        </ErrorBoundary>
        <ErrorBoundary>
          <ApprovalSettings currentMode={instance.approvalMode} />
        </ErrorBoundary>
        <ErrorBoundary>
          <SavedLoginsSettings />
        </ErrorBoundary>
        <ErrorBoundary>
          <NotificationSettings />
        </ErrorBoundary>
        {data.telegramConfigured && (
          <ErrorBoundary>
            <TelegramSettings />
          </ErrorBoundary>
        )}
        <ErrorBoundary>
          <TimezoneSettings currentTimezone={data.timezone} />
        </ErrorBoundary>
        <ErrorBoundary>
          <AppearanceSettings />
        </ErrorBoundary>
        <AdvancedSettings currentModel={instance.anthropicModel} />
      </div>
      <div className="mt-4">
        <LogOutButton />
      </div>
    </>
  );
}
