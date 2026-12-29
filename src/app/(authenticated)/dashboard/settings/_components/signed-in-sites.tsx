"use client";

import { trpc, type RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { useRemovedIds } from "../../_components/undo/use-removed-ids";
import { SettingsList } from "./settings-list";
import { SettingsSection } from "./settings-section";
import { getSiteId, signOutOfSite } from "./sign-out-of-site";
import { SignedInSiteRow } from "./signed-in-site-row";

interface SignedInSitesProps {
  sites: RouterOutputs["browser"]["listSites"];
}

/** Only there once the assistant's browser signed in somewhere. */
export function SignedInSites({ sites }: SignedInSitesProps) {
  const utils = trpc.useUtils();
  if (sites.length === 0) return null;

  const handleSignOut = (site: string | null) =>
    signOutOfSite(site, () => {
      // It may sign in there again, and then has to show.
      void utils.browser.listSites
        .invalidate()
        .then(() => useRemovedIds.getState().show(getSiteId(site)));
    });

  return (
    <SettingsSection
      title="Signed-in sites"
      description="Its browser is signed in here now."
    >
      <SettingsList>
        {sites.map((site) => (
          <SignedInSiteRow
            key={site.site}
            site={site}
            onSignOut={() => handleSignOut(site.site)}
          />
        ))}
      </SettingsList>
      {sites.length > 1 && (
        <Button
          variant="outline"
          size="fit"
          className="mt-2"
          onClick={() => handleSignOut(null)}
        >
          Sign out everywhere
        </Button>
      )}
    </SettingsSection>
  );
}
