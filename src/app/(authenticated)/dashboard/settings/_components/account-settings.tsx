"use client";

import { ErrorBoundary } from "~/components/core/error-boundary";
import { DangerZone } from "./danger-zone";
import { LogOutRow } from "./log-out-row";
import { SettingsCard } from "./settings-card";

export function AccountSettings({ accountLabel }: { accountLabel: string }) {
  return (
    <div className="space-y-8">
      <SettingsCard>
        <LogOutRow accountLabel={accountLabel} />
      </SettingsCard>
      <ErrorBoundary>
        <DangerZone />
      </ErrorBoundary>
    </div>
  );
}
