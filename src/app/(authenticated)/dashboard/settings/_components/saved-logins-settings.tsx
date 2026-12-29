"use client";

import type { RouterOutputs } from "~/clients/trpc";
import { SavedLoginRow } from "./saved-login-row";
import { SettingsList } from "./settings-list";
import { SettingsSection } from "./settings-section";

interface SavedLoginsSettingsProps {
  logins: RouterOutputs["assistant"]["listSavedLogins"];
}

/** Only there once a login was saved, which happens on a card in the thread. */
export function SavedLoginsSettings({ logins }: SavedLoginsSettingsProps) {
  if (logins.length === 0) return null;

  return (
    <SettingsSection
      title="Saved logins"
      description="It uses these to sign in again."
    >
      <SettingsList>
        {logins.map((login) => (
          <SavedLoginRow key={login.id} login={login} />
        ))}
      </SettingsList>
    </SettingsSection>
  );
}
