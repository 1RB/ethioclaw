"use client";

import { trpc } from "~/clients/trpc";
import { useHydrated } from "~/components/core/use-hydrated";
import { ErrorDisplay } from "~/components/core/error-display";
import { getAssistantName } from "~/lib/greeting";
import { MessageButton } from "../../_components/shell/message-button";
import { PageFrame } from "../../_components/shell/page-frame";
import { AssistantSentence } from "./assistant-sentence";
import { SettingsContent } from "./settings-content";
import { SettingsSkeleton } from "./settings.skeleton";
import { useSettingsSync } from "./use-settings-sync";

interface SettingsDoorProps {
  assistantName: string;
  accountLabel: string;
}

/** The second door: the assistant itself, in a sentence whose values can be changed. */
export function SettingsDoor({
  assistantName,
  accountLabel,
}: SettingsDoorProps) {
  useSettingsSync();
  const isHydrated = useHydrated();
  const { data, isLoading, refetch } = trpc.trustclaw.getInstance.useQuery();
  const footer = <MessageButton assistantName={assistantName} />;

  if (!isHydrated || isLoading) {
    return (
      <PageFrame
        isDoor
        title="Settings"
        heading={<h1 className="sr-only">Settings</h1>}
        footer={footer}
      >
        <SettingsSkeleton />
      </PageFrame>
    );
  }

  const instance = data?.instance;
  if (!data || !instance) {
    return (
      <PageFrame isDoor title="Settings" footer={footer}>
        <ErrorDisplay
          message="Your settings couldn't be loaded."
          retryText="Try again"
          onRetry={() => void refetch()}
        />
      </PageFrame>
    );
  }

  return (
    <PageFrame
      isDoor
      title="Settings"
      heading={
        <AssistantSentence
          name={getAssistantName(data.onboardingState?.name)}
          writingStyle={data.onboardingState?.writingStyle ?? null}
          customStyle={data.onboardingState?.customStyle ?? null}
          hasOwnPersonality={instance.soulPrompt !== null}
          approvalMode={instance.approvalMode}
        />
      }
      footer={footer}
    >
      <SettingsContent
        accountLabel={accountLabel}
        timezone={data.timezone}
        model={instance.anthropicModel}
        hasTelegram={data.telegramConfigured}
      />
    </PageFrame>
  );
}
