"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { keepPreviousData } from "@tanstack/react-query";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { LoadMore } from "../../activity/_components/load-more";
import { ToolkitList } from "./toolkit-list";
import { ToolkitListSkeleton } from "./toolkit-list.skeleton";
import { ToolkitSearch } from "./toolkit-search";

type Filter = "all" | "connected";

// The server ignores shorter searches.
const MIN_SEARCH_LENGTH = 3;

export function ToolkitsClient() {
  const [typed, setTyped] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  // What was tapped is gone then, so what took its place gets the focus
  const [wasFiltered, setWasFiltered] = useState(false);
  const term = typed.trim();
  const search = term.length >= MIN_SEARCH_LENGTH ? term : undefined;
  const showsConnectedFirst = filter === "all" && !search;

  const connected = trpc.toolkits.getToolkits.useInfiniteQuery(
    { isConnected: true, limit: 20 },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      refetchOnMount: "always",
      enabled: showsConnectedFirst,
    },
  );
  const {
    data,
    isLoading,
    isFetching,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    isPlaceholderData,
  } = trpc.toolkits.getToolkits.useInfiniteQuery(
    {
      ...(search && { search }),
      ...(filter === "connected" && { isConnected: true }),
      limit: 20,
    },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      placeholderData: keepPreviousData,
      refetchOnMount: "always",
    },
  );

  const connectedItems = showsConnectedFirst
    ? (connected.data?.pages.flatMap((page) => page.items) ?? [])
    : [];
  const shownAbove = new Set(connectedItems.map((item) => item.slug));
  const items = (data?.pages.flatMap((page) => page.items) ?? []).filter(
    (item) => !shownAbove.has(item.slug),
  );

  const showFilter = (next: Filter) => {
    setFilter(next);
    setWasFiltered(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <ToolkitSearch
          onSearch={(next) => {
            setTyped(next);
            setWasFiltered(false);
          }}
          isLoading={isFetching && !isFetchingNextPage && !isLoading}
        />
        {term && !search && (
          <p
            className="text-muted-foreground text-detail mt-2 px-4"
            role="status"
          >
            Type at least {MIN_SEARCH_LENGTH} letters to search.
          </p>
        )}
      </div>

      {filter === "connected" && (
        <Button
          autoFocus
          variant="ghost"
          size="fit"
          className="-ml-1 px-3"
          onClick={() => showFilter("all")}
        >
          <ArrowLeft />
          All apps
        </Button>
      )}

      {isLoading || connected.isLoading ? (
        <ToolkitListSkeleton />
      ) : error && !data ? (
        <ErrorDisplay
          message="Apps couldn't be loaded."
          retryText="Try again"
          onRetry={() => void refetch()}
        />
      ) : (
        <div
          className={cn(
            "transition-opacity",
            isPlaceholderData && "opacity-60",
          )}
        >
          {connectedItems.length > 0 && (
            <section className="mb-8" aria-labelledby="connected-apps">
              <h2 id="connected-apps" className="text-section mb-3 px-4">
                Connected
              </h2>
              <ToolkitList toolkits={connectedItems} />
              {connected.hasNextPage && (
                <Button
                  autoFocus={wasFiltered}
                  variant="ghost"
                  size="fit"
                  className="mt-2"
                  onClick={() => showFilter("connected")}
                >
                  See all connected apps
                </Button>
              )}
            </section>
          )}
          {connectedItems.length > 0 && items.length > 0 && (
            <h2 className="text-section mb-3 px-4">More apps</h2>
          )}
          {items.length > 0 ? (
            <ToolkitList toolkits={items} />
          ) : isFetching ||
            hasNextPage ||
            connectedItems.length > 0 ? null : search ? (
            <p className="text-muted-foreground text-row px-4 break-words">
              {filter === "connected"
                ? `No connected app matches “${search}”.`
                : `No app matches “${search}”. Check the spelling, or try the company's name.`}
            </p>
          ) : filter === "connected" ? (
            <p className="text-muted-foreground text-row px-4">
              No apps are connected anymore.
            </p>
          ) : (
            <ErrorDisplay
              message="No apps are available right now."
              retryText="Check again"
              onRetry={() => void refetch()}
            />
          )}
          <LoadMore
            hasNextPage={hasNextPage && !isPlaceholderData}
            isFetchingNextPage={isFetchingNextPage}
            isFetchNextPageError={isFetchNextPageError}
            onLoadMore={() => void fetchNextPage()}
          />
        </div>
      )}
    </div>
  );
}
