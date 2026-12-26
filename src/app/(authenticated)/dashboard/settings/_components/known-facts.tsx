"use client";

import { trpc } from "~/clients/trpc";
import { Skeleton } from "~/components/ui/skeleton";
import { DoorLink } from "../../_components/shell/door-link";
import { SectionError } from "../../_components/today/section-error";
import { useRemovedIds } from "../../_components/undo/use-removed-ids";

const MAX_SHOWN = 3;

/** The newest things it remembers. The page behind has all of them. */
export function KnownFacts() {
  const removedIds = useRemovedIds(({ ids }) => ids);
  const { data, error, refetch } = trpc.trustclaw.getMemories.useInfiniteQuery(
    { limit: 100 },
    { getNextPageParam: (lastPage) => lastPage.nextCursor },
  );

  if (!data) {
    return error ? (
      <SectionError
        message="Its memories couldn't be loaded."
        onRetry={() => void refetch()}
      />
    ) : (
      <Skeleton className="my-4 h-4 w-3/5" />
    );
  }

  const memories = data.pages
    .flatMap((page) => page.items)
    .filter(({ id }) => !removedIds.has(id));

  return (
    <>
      {memories.length === 0 ? (
        <p className="text-row py-2">
          Nothing yet. Tell it something, or just talk.
        </p>
      ) : (
        <ul>
          {memories.slice(0, MAX_SHOWN).map(({ id, content }) => (
            <li key={id} className="text-row py-2">
              <p className="line-clamp-2 break-words">{content}</p>
            </li>
          ))}
        </ul>
      )}
      <DoorLink href="/dashboard/memory">
        {memories.length > MAX_SHOWN ? "All memories" : "Add or change"}
      </DoorLink>
    </>
  );
}
