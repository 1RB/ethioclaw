"use client";

import { trpc } from "~/clients/trpc";
import { useRemovedIds } from "../../_components/undo/use-removed-ids";
import { EVERY_SITE, getSiteId } from "./sign-out-of-site";

/** Where its browser is signed in, without those that are on their way out. */
export function useVisibleSites() {
  const query = trpc.browser.listSites.useQuery();
  const removedIds = useRemovedIds(({ ids }) => ids);
  const sites = removedIds.has(EVERY_SITE)
    ? []
    : query.data?.filter(({ site }) => !removedIds.has(getSiteId(site)));

  return { ...query, sites };
}
