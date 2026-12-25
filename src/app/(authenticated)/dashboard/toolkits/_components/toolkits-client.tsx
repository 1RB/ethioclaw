"use client";

import { useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { Button } from "~/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { LoadMore } from "../../activity/_components/load-more";
import { ToolkitGrid } from "./toolkit-grid";
import { ToolkitSearch } from "./toolkit-search";
import { ToolkitsClientSkeleton } from "./toolkits-client.skeleton";

type Filter = "all" | "connected";

// The server ignores shorter searches.
const MIN_SEARCH_LENGTH = 3;

export function ToolkitsClient() {
  const [typed, setTyped] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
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

  return (
    <Tabs
      value={filter}
      onValueChange={(value) => {
        if (value === "all" || value === "connected") setFilter(value);
      }}
      className="block"
    >
      <div className="bg-background sticky top-0 z-10 -mx-4 px-4 py-3 @xl:mx-0 @xl:px-0">
        <div className="flex flex-col gap-3 @xl:flex-row @xl:items-center @xl:justify-between">
          <TabsList className="h-12.5! p-0.5! pointer-fine:h-9!">
            <TabsTrigger value="all" className="px-[min(1rem,5vw)]">
              All
            </TabsTrigger>
            <TabsTrigger value="connected" className="px-[min(1rem,5vw)]">
              Connected
            </TabsTrigger>
          </TabsList>
          <ToolkitSearch
            onSearch={setTyped}
            isLoading={isFetching && !isFetchingNextPage && !isLoading}
          />
        </div>
        {term && !search && (
          <p className="text-muted-foreground text-row mt-2" role="status">
            Type at least {MIN_SEARCH_LENGTH} letters to search.
          </p>
        )}
      </div>

      <TabsContent value={filter}>
        {isLoading || connected.isLoading ? (
          <ToolkitsClientSkeleton />
        ) : error && !data ? (
          <ErrorDisplay
            message="Apps couldn't be loaded."
            retryText="Try again"
            onRetry={() => void refetch()}
          />
        ) : (
          <div
            className={
              isPlaceholderData
                ? "opacity-60 transition-opacity"
                : "transition-opacity"
            }
          >
            {connectedItems.length > 0 && (
              <section className="mt-3 mb-10">
                <h2 className="text-section">Connected</h2>
                <div className="mt-1">
                  <ToolkitGrid toolkits={connectedItems} />
                </div>
                {connected.hasNextPage && (
                  <Button
                    variant="ghost"
                    className="-mx-4 mt-2 h-11"
                    onClick={() => setFilter("connected")}
                  >
                    See all connected apps
                  </Button>
                )}
              </section>
            )}
            {connectedItems.length > 0 && items.length > 0 && (
              <h2 className="text-section mb-1">More apps</h2>
            )}
            {items.length > 0 ? (
              <ToolkitGrid toolkits={items} />
            ) : isFetching ||
              hasNextPage ||
              connectedItems.length > 0 ? null : search ? (
              <p className="text-muted-foreground text-row py-10 break-words">
                No app matches &ldquo;{search}&rdquo;. Check the spelling, or
                try the company&apos;s name.
              </p>
            ) : filter === "connected" ? (
              <div className="py-10">
                <h2 className="text-section">No apps connected yet</h2>
                <p className="text-muted-foreground text-row mt-1 max-w-prose">
                  Email and calendar are good first choices. They&apos;re what
                  the morning brief reads.
                </p>
                <Button
                  variant="outline"
                  className="mt-4 h-11 pointer-fine:h-9"
                  onClick={() => setFilter("all")}
                >
                  Browse apps
                </Button>
              </div>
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
      </TabsContent>
    </Tabs>
  );
}
