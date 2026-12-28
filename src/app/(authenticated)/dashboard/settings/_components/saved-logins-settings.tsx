"use client";

import { trpc } from "~/clients/trpc";
import { useRemovedIds } from "../../_components/undo/use-removed-ids";
import { SavedLoginRow } from "./saved-login-row";
import { SettingsRow } from "./settings-row";

/** Only there once a login was saved, which happens on a card in the thread. */
export function SavedLoginsSettings() {
  const { data } = trpc.assistant.listSavedLogins.useQuery();
  const removedIds = useRemovedIds(({ ids }) => ids);
  const logins = data?.filter(({ id }) => !removedIds.has(id)) ?? [];
  if (logins.length === 0) return null;

  return (
    <SettingsRow
      id="logins"
      value={String(logins.length)}
      title="Saved logins"
      description="Your assistant can sign in to these sites. The passwords are encrypted, and it never sees them."
    >
      <ul className="divide-border divide-y">
        {logins.map((login) => (
          <SavedLoginRow key={login.id} login={login} />
        ))}
      </ul>
    </SettingsRow>
  );
}
