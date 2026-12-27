import { ErrorBoundary } from "~/components/core/error-boundary";
import { NotificationSettings } from "../../_components/notifications/notification-settings";
import { DoorLink } from "../../_components/shell/door-link";
import { DoorSection } from "../../_components/shell/door-section";
import { AdvancedSettings } from "./advanced-settings";
import { AppearanceSettings } from "./appearance-settings";
import { ConnectedApps } from "./connected-apps";
import { KnownFacts } from "./known-facts";
import { LogOutRow } from "./log-out-row";
import { SavedLoginsSettings } from "./saved-logins-settings";
import { SignedInSites } from "./signed-in-sites";
import { TelegramSettings } from "./telegram-settings";
import { TimezoneSettings } from "./timezone-settings";

interface SettingsContentProps {
  accountLabel: string;
  timezone: string;
  model: string;
  hasTelegram: boolean;
}

export function SettingsContent({
  accountLabel,
  timezone,
  model,
  hasTelegram,
}: SettingsContentProps) {
  return (
    <div className="space-y-9">
      <DoorSection title="What it knows about you">
        <KnownFacts />
      </DoorSection>
      <DoorSection title="What it can use">
        <ConnectedApps />
        <ErrorBoundary>
          <SavedLoginsSettings />
        </ErrorBoundary>
        <ErrorBoundary>
          <SignedInSites />
        </ErrorBoundary>
        <DoorLink href="/dashboard/crew">Crew, to hand work to</DoorLink>
      </DoorSection>
      <DoorSection title="Where it reaches you">
        <NotificationSettings />
        {hasTelegram && <TelegramSettings />}
      </DoorSection>
      <DoorSection title="This account">
        <TimezoneSettings currentTimezone={timezone} />
        <AppearanceSettings />
        <AdvancedSettings currentModel={model} />
        <LogOutRow accountLabel={accountLabel} />
      </DoorSection>
    </div>
  );
}
