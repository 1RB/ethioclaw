"use client";

import { useState } from "react";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { Input } from "~/components/ui/input";
import { useRemovedIds } from "../../_components/undo/use-removed-ids";
import { LoadMore } from "../../activity/_components/load-more";
import { MemoryListSkeleton } from "./memory-list.skeleton";
import { MemoryRow } from "./memory-row";

export function MemoryList() {
  const [search, setSearch] = useState("");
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
      <div className="border-border border-t py-8">
        <h2 className="text-section">No memories yet</h2>
        <p className="text-muted-foreground text-row mt-1 max-w-prose">
          Add something above, or tell your assistant &ldquo;remember
          that&hellip;&rdquo;. Good first things: your job, the people you
          mention often, how you like to be written to.
        </p>
      </div>
    );
  }

  const term = search.trim().toLowerCase();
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
    <section>
      <div className="mb-4 flex flex-col gap-2 @xl:flex-row @xl:items-center @xl:justify-between">
        <p className="text-muted-foreground text-row" role="status">
          {matches.length} {noun}
          {hasNextPage && " so far, more to load"}
        </p>
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search memories"
          aria-label="Search memories"
          className="h-11 @xl:w-64 pointer-fine:h-9"
        />
      </div>
      {matches.length === 0 ? (
        <p className="border-border text-muted-foreground text-row border-t py-6 break-words">
          {hasNextPage
            ? "No match yet. Checking older memories."
            : `Nothing matches "${search.trim()}". Try a different word.`}
        </p>
      ) : (
        <ul className="divide-border border-border divide-y border-t">
          {matches.map((memory) => (
            <MemoryRow key={memory.id} memory={memory} />
          ))}
        </ul>
      )}
      <LoadMore
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        isFetchNextPageError={isFetchNextPageError}
        onLoadMore={() => void fetchNextPage()}
      />
    </section>
  );
}
