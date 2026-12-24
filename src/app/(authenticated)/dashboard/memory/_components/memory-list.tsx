"use client";

import { useState } from "react";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { Input } from "~/components/ui/input";
import { LoadMore } from "../../activity/_components/load-more";
import { MemoryListSkeleton } from "./memory-list.skeleton";
import { MemoryRow } from "./memory-row";

export function MemoryList() {
  const [search, setSearch] = useState("");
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

  const memories = data?.pages.flatMap((page) => page.items) ?? [];
  if (memories.length === 0) {
    return (
      <div className="border-border border-t py-8">
        <h2 className="text-base">Nothing remembered yet</h2>
        <p className="text-muted-foreground mt-1 max-w-prose text-sm">
          Add something above, or tell your assistant &ldquo;remember
          that&hellip;&rdquo; in chat. Good first things: your job, the people
          you mention often, how you like to be written to.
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
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground text-sm" role="status">
          {matches.length} {noun}
          {hasNextPage && " so far, more to load"}
        </p>
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search memories"
          aria-label="Search memories"
          className="h-11 sm:h-9 sm:w-64"
        />
      </div>
      {matches.length === 0 ? (
        <p className="border-border text-muted-foreground border-t py-6 text-sm break-words">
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
