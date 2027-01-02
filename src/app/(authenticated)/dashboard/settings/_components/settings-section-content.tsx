"use client";

import { trpc } from "~/clients/trpc";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { ErrorDisplay } from "~/components/core/error-display";
import { getAssistantName } from "~/lib/greeting";
import { NotificationSettings } from "../../_components/notifications/notification-settings";
import { useShell } from "../../_components/shell/shell-context";
import { AccountSettings } from "./account-settings";
import { ApiKeySettings } from "./api-key-settings";
import { AppearanceSettings } from "./appearance-settings";
import { ApprovalSettings } from "./approval-settings";
import { AssistantNameForm } from "./assistant-name-form";
import { ModelSettings } from "./model-settings";
import { SettingsCard } from "./settings-card";
import type { SettingsSectionName } from "./settings-pages";
import { SettingsSection } from "./settings-section";
import { SettingsSkeleton } from "./settings.skeleton";
import { TelegramSettings } from "./telegram-settings";
import { TimezoneSettings } from "./timezone-settings";
import { UsageOverTime } from "./usage-over-time";
import { UsageToday } from "./usage-today";
import { WebsitesSettings } from "./websites-settings";
import { WritingStyleField } from "./writing-style-field";

/** What can be set on one page of Settings. */
export function SettingsSectionContent({
  section,
}: {
  section: SettingsSectionName;
}) {
  const { accountLabel } = useShell();
  const { data, isLoading, refetch } = trpc.trustclaw.getInstance.useQuery();

  if (isLoading) return <SettingsSkeleton />;
  const instance = data?.instance;
  if (!data || !instance) {
    return (
      <ErrorDisplay
        message="Your settings couldn't be loaded."
        retryText="Try again"
        onRetry={() => void refetch()}
      />
    );
  }

  switch (section) {
    case "assistant":
      return (
        <div className="space-y-8">
          <SettingsCard>
            <AssistantNameForm
              name={getAssistantName(data.onboardingState?.name)}
            />
          </SettingsCard>
          <WritingStyleField
            current={data.onboardingState?.writingStyle ?? null}
            customStyle={data.onboardingState?.customStyle ?? null}
            hasOwnPersonality={instance.soulPrompt !== null}
          />
        </div>
      );
    case "permissions":
      return (
        <SettingsCard>
          <ApprovalSettings currentMode={instance.approvalMode} />
        </SettingsCard>
      );
    case "telegram":
      return data.telegramConfigured ? (
        <TelegramSettings />
      ) : (
        <p className="text-row">Telegram isn&apos;t set up here yet.</p>
      );
    case "websites":
      return <WebsitesSettings />;
    case "notifications":
      return <NotificationSettings />;
    case "appearance":
      return <AppearanceSettings />;
    case "time-zone":
      return <TimezoneSettings currentTimezone={data.timezone} />;
    case "usage":
      return (
        <div className="space-y-8">
          <ErrorBoundary>
            <SettingsSection title="Today">
              <UsageToday />
            </SettingsSection>
          </ErrorBoundary>
          <ErrorBoundary>
            <ModelSettings currentModel={instance.anthropicModel} />
          </ErrorBoundary>
          <ErrorBoundary>
            <UsageOverTime />
          </ErrorBoundary>
        </div>
      );
    case "api-key":
      return <ApiKeySettings />;
    case "account":
      return <AccountSettings accountLabel={accountLabel} />;
  }
}
