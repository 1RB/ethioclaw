"use client";

import { trpc } from "~/clients/trpc";

/** Nothing of their own is in Today yet. Null until that is known. */
export function useIsFirstDay(hasBrief: boolean): boolean | null {
  const tasks = trpc.trustclaw.getCronJobs.useInfiniteQuery(
    { limit: 100 },
    { getNextPageParam: (lastPage) => lastPage.nextCursor },
  );
  const panels = trpc.assistant.listPanels.useQuery();
  const approvals = trpc.assistant.listApprovals.useQuery();

  if (
    hasBrief ||
    tasks.data?.pages[0]?.items.length ||
    panels.data?.length ||
    approvals.data?.length ||
    tasks.isError ||
    panels.isError ||
    approvals.isError
  ) {
    return false;
  }
  return tasks.data && panels.data && approvals.data ? true : null;
}
