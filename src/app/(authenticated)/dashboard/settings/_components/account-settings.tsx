"use client";

import { ErrorBoundary } from "~/components/core/error-boundary";
import { DeleteAssistantRow } from "./delete-assistant-row";
import { LogOutRow } from "./log-out-row";
import { SettingsCard } from "./settings-card";

export function AccountSettings({ accountLabel }: { accountLabel: string }) {
  return (
    <div className="space-y-4">
      <SettingsCard>
        <LogOutRow accountLabel={accountLabel} />
      </SettingsCard>
      <ErrorBoundary>
        <SettingsCard>
          <DeleteAssistantRow />
        </SettingsCard>
      </ErrorBoundary>
    </div>
  );
}
