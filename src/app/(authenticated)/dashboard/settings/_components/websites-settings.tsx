"use client";

import { ErrorBoundary } from "~/components/core/error-boundary";
import { Skeleton } from "~/components/ui/skeleton";
import { SectionError } from "../../_components/today/section-error";
import { SavedLoginsSettings } from "./saved-logins-settings";
import { SettingsCard } from "./settings-card";
import { SignedInSites } from "./signed-in-sites";
import { useVisibleLogins } from "./use-visible-logins";
import { useVisibleSites } from "./use-visible-sites";

/** Both lists fill up by themselves, so without any it says how. */
export function WebsitesSettings() {
  const { sites, ...siteQuery } = useVisibleSites();
  const { logins, ...loginQuery } = useVisibleLogins();

  if (siteQuery.isLoading || loginQuery.isLoading) {
    return <Skeleton className="rounded-panel h-28 w-full" />;
  }
  if (sites?.length === 0 && logins?.length === 0) {
    return (
      <SettingsCard>
        <p className="text-row font-medium">No sites yet</p>
        <p className="text-muted-foreground text-row mt-1 max-w-prose">
          Ask your assistant to do something on a site that needs a sign-in. You
          type the password on a private card, and the site shows up here.
        </p>
      </SettingsCard>
    );
  }

  return (
    <div className="space-y-8">
      {sites ? (
        <ErrorBoundary>
          <SignedInSites sites={sites} />
        </ErrorBoundary>
      ) : (
        <SectionError
          message="The signed-in sites couldn't be loaded."
          onRetry={() => void siteQuery.refetch()}
        />
      )}
      {logins ? (
        <ErrorBoundary>
          <SavedLoginsSettings logins={logins} />
        </ErrorBoundary>
      ) : (
        <SectionError
          message="The saved logins couldn't be loaded."
          onRetry={() => void loginQuery.refetch()}
        />
      )}
    </div>
  );
}
