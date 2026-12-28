"use client";

import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { useRemovedIds } from "../../_components/undo/use-removed-ids";
import { SettingsRow } from "./settings-row";
import { EVERY_SITE, getSiteId, signOutOfSite } from "./sign-out-of-site";
import { SignedInSiteRow } from "./signed-in-site-row";

/** Only there once the assistant's browser signed in somewhere. */
export function SignedInSites() {
  const utils = trpc.useUtils();
  const { data } = trpc.browser.listSites.useQuery();
  const removedIds = useRemovedIds(({ ids }) => ids);
  const sites = removedIds.has(EVERY_SITE)
    ? []
    : (data?.filter(({ site }) => !removedIds.has(getSiteId(site))) ?? []);
  if (sites.length === 0) return null;

  const handleSignOut = (site: string | null) =>
    signOutOfSite(site, () => {
      // It may sign in there again, and then has to show.
      void utils.browser.listSites
        .invalidate()
        .then(() => useRemovedIds.getState().show(getSiteId(site)));
    });

  return (
    <SettingsRow
      id="sites"
      value={String(sites.length)}
      title="Signed-in sites"
      description="Your assistant's own browser stays signed in to these, so it doesn't have to ask each time."
    >
      <ul className="divide-border divide-y">
        {sites.map((site) => (
          <SignedInSiteRow
            key={site.site}
            site={site}
            onSignOut={() => handleSignOut(site.site)}
          />
        ))}
      </ul>
      {sites.length > 1 && (
        <Button
          variant="outline"
          size="touch"
          className="mt-3"
          onClick={() => handleSignOut(null)}
        >
          Sign out everywhere
        </Button>
      )}
    </SettingsRow>
  );
}
