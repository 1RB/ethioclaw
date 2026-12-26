"use client";

import { trpc } from "~/clients/trpc";
import { Skeleton } from "~/components/ui/skeleton";
import { DoorLink } from "../../_components/shell/door-link";
import { SectionError } from "../../_components/today/section-error";
import { ToolkitLogo } from "../../toolkits/_components/toolkit-logo";

const MAX_SHOWN = 6;

/** Asked from Composio, so it can come a little later than the rest. */
export function ConnectedApps() {
  const { data, error, refetch } = trpc.toolkits.getToolkits.useInfiniteQuery(
    { isConnected: true, limit: 20 },
    { getNextPageParam: (lastPage) => lastPage.nextCursor },
  );
  const apps = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <>
      {!data ? (
        error ? (
          <SectionError
            message="Your apps couldn't be loaded."
            onRetry={() => void refetch()}
          />
        ) : (
          <div className="flex gap-4 py-1.5">
            <Skeleton className="h-10 w-28 rounded-lg" />
            <Skeleton className="h-10 w-32 rounded-lg" />
          </div>
        )
      ) : (
        apps.length > 0 && (
          <ul className="flex flex-wrap gap-x-5 gap-y-3 py-1.5">
            {apps.slice(0, MAX_SHOWN).map(({ slug, name, logo }) => (
              <li key={slug} className="flex min-w-0 items-center gap-2.5">
                <ToolkitLogo name={name} logo={logo} />
                <span className="text-row truncate">{name}</span>
              </li>
            ))}
          </ul>
        )
      )}
      <DoorLink href="/dashboard/toolkits">
        {apps.length > 0 ? "All apps" : "Connect an app"}
      </DoorLink>
    </>
  );
}
