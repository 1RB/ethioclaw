"use client";

import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { Skeleton } from "~/components/ui/skeleton";
import { SavedLoginsSettings } from "./saved-logins-settings";
import { SettingsCard } from "./settings-card";
import { SignedInSites } from "./signed-in-sites";

/** Both lists fill up by themselves, so without any it says how. */
export function WebsitesSettings() {
  const sites = trpc.browser.listSites.useQuery();
  const logins = trpc.assistant.listSavedLogins.useQuery();

  if (sites.isLoading || logins.isLoading) {
    return <Skeleton className="rounded-panel h-28 w-full" />;
  }
  if (!sites.data || !logins.data) {
    return (
      <ErrorDisplay
        message="Your websites couldn't be loaded."
        retryText="Try again"
        onRetry={() => void Promise.all([sites.refetch(), logins.refetch()])}
      />
    );
  }
  if (sites.data.length === 0 && logins.data.length === 0) {
    return (
      <SettingsCard>
        <p className="text-row font-medium">No websites yet</p>
        <p className="text-muted-foreground text-row mt-1 max-w-prose">
          Ask your assistant to do something on a site that needs a sign-in. You
          type the password on a private card, and the site shows up here.
        </p>
      </SettingsCard>
    );
  }

  return (
    <div className="space-y-8">
      <SignedInSites />
      <SavedLoginsSettings />
    </div>
  );
}
