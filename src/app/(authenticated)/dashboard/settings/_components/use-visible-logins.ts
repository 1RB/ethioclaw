"use client";

import { trpc } from "~/clients/trpc";
import { useRemovedIds } from "../../_components/undo/use-removed-ids";

/** The saved logins, without those that are on their way out. */
export function useVisibleLogins() {
  const query = trpc.assistant.listSavedLogins.useQuery();
  const removedIds = useRemovedIds(({ ids }) => ids);

  return {
    ...query,
    logins: query.data?.filter(({ id }) => !removedIds.has(id)),
  };
}
