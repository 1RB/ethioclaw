import { showInfoToast } from "~/components/core/toast-notifications";
import { lastingClient } from "../../_components/undo/lasting-client";
import { removeWithUndo } from "../../_components/undo/remove-with-undo";

/** What stands for all sites among those that were removed. */
export const EVERY_SITE = "site:*";

export function getSiteId(site: string | null): string {
  return site === null ? EVERY_SITE : `site:${site}`;
}

/** Signs the assistant's browser out of a site, or of all. */
export function signOutOfSite(
  site: string | null,
  onCommitted: () => void,
): void {
  removeWithUndo({
    id: getSiteId(site),
    message: site === null ? "Signed out everywhere" : `Signed out of ${site}`,
    commit: async () => {
      const { isOpenElsewhere } = await lastingClient.browser.signOut.mutate({
        site,
      });
      if (isOpenElsewhere) {
        showInfoToast(
          "A page that is open right now may stay signed in until it closes",
        );
      }
    },
    onCommitted,
  });
}
