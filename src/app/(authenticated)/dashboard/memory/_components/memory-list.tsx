"use client";

import { useState } from "react";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { useRemovedIds } from "../../_components/undo/use-removed-ids";
import { LoadMore } from "../../activity/_components/load-more";
import { SettingsCard } from "../../settings/_components/settings-card";
import { SettingsList } from "../../settings/_components/settings-list";
import { MemoryListSkeleton } from "./memory-list.skeleton";
import { MemoryRow } from "./memory-row";
import { MemorySearch } from "./memory-search";

/** From here on it doesn't fit on one screen. */
const LONG_LIST = 10;

export function MemoryList() {
  // Null until something was typed, so the field can't go away from under it
  const [search, setSearch] = useState<string | null>(null);
  const removedIds = useRemovedIds(({ ids }) => ids);
  const {
    data,
    isLoading,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = trpc.trustclaw.getMemories.useInfiniteQuery(
    { limit: 100 },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      // Chat can save memories while this screen is closed.
      refetchOnMount: "always",
    },
  );

  if (isLoading) return <MemoryListSkeleton />;
  if (error && !data) {
    return (
      <ErrorDisplay
        message="Your memories couldn't be loaded."
        retryText="Try again"
        onRetry={() => void refetch()}
      />
    );
  }

  const memories = (data?.pages.flatMap((page) => page.items) ?? []).filter(
    ({ id }) => !removedIds.has(id),
  );
  if (memories.length === 0) {
    return (
      <SettingsCard>
        <p className="text-row font-medium">No memories yet</p>
        <p className="text-muted-foreground text-row mt-1 max-w-prose">
          Add something, or tell your assistant &ldquo;remember
          that&hellip;&rdquo;. Good first things: your job, the people you
          mention often, how you like to be written to.
        </p>
      </SettingsCard>
    );
  }

  const hasSearch =
    memories.length > LONG_LIST || hasNextPage || search !== null;
  const term = (search ?? "").trim().toLowerCase();
  const matches = term
    ? memories.filter((memory) => memory.content.toLowerCase().includes(term))
    : memories;
  const noun = term
    ? matches.length === 1
      ? "match"
      : "matches"
    : matches.length === 1
      ? "memory"
      : "memories";

  return (
    <section aria-labelledby="memories">
      <div className="mb-3 flex flex-col gap-3 @xl:flex-row @xl:items-center @xl:justify-between">
        <h2 id="memories" className="text-section px-4">
          <span role="status">
            {matches.length} {noun}
            {hasNextPage && " so far, more to load"}
          </span>
        </h2>
        {hasSearch && (
          <MemorySearch value={search ?? ""} onChange={setSearch} />
        )}
      </div>
      <SettingsCard>
        {matches.length === 0 ? (
          <p className="text-muted-foreground text-row break-words">
            {hasNextPage
              ? "No match yet. Checking older memories."
              : `Nothing matches “${search?.trim()}”. Try a different word.`}
          </p>
        ) : (
          <SettingsList>
            {matches.map((memory) => (
              <MemoryRow key={memory.id} memory={memory} />
            ))}
          </SettingsList>
        )}
      </SettingsCard>
      <LoadMore
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        isFetchNextPageError={isFetchNextPageError}
        onLoadMore={() => void fetchNextPage()}
      />
      {!hasNextPage && (
        <p className="text-muted-foreground text-detail mt-3 max-w-prose px-4">
          Your assistant also keeps a short summary of older messages, which
          isn&apos;t shown here.
        </p>
      )}
    </section>
  );
}
