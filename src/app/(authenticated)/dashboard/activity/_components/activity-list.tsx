"use client";

import { useState } from "react";
import moment from "moment";
import Link from "next/link";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { Button } from "~/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { ActivityDays } from "./activity-days";
import { ActivityListSkeleton } from "./activity-list.skeleton";
import { LoadMore } from "./load-more";
import { WaitingLink } from "./waiting-link";

type Filter = "all" | "failed";

export function ActivityList() {
  const [filter, setFilter] = useState<Filter>("all");
  const {
    data,
    isLoading,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = trpc.assistant.getActivity.useInfiniteQuery(
    { limit: 40 },
    { getNextPageParam: (lastPage) => lastPage.nextCursor },
  );

  if (isLoading) return <ActivityListSkeleton />;
  if (error && !data) {
    return (
      <ErrorDisplay
        message="Your activity couldn't be loaded."
        retryText="Try again"
        onRetry={() => void refetch()}
      />
    );
  }

  const items = data?.pages.flatMap((page) => page.items) ?? [];
  const failed = items.filter(
    ({ outcome }) => outcome === "failed" || outcome === "interrupted",
  );
  const oldest = items[items.length - 1];
  const loadMoreProps = {
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    onLoadMore: () => void fetchNextPage(),
  };

  return (
    <Tabs
      value={filter}
      onValueChange={(value) => {
        if (value === "all" || value === "failed") setFilter(value);
      }}
      className="gap-6"
    >
      <WaitingLink />
      <TabsList className="h-12.5! p-0.5! pointer-fine:h-9!">
        <TabsTrigger value="all" className="px-[min(1rem,5vw)]">
          All
        </TabsTrigger>
        <TabsTrigger value="failed" className="px-[min(1rem,5vw)]">
          Failed
        </TabsTrigger>
      </TabsList>

      <TabsContent value="all">
        {items.length === 0 && !hasNextPage ? (
          <div className="border-border border-t py-10">
            <h2 className="text-section">No activity yet</h2>
            <p className="text-muted-foreground text-row mt-1 max-w-prose">
              When your assistant uses an app, saves a memory or runs a
              scheduled task, it shows up here.
            </p>
            <Button
              asChild
              variant="outline"
              className="mt-4 h-11 pointer-fine:h-9"
            >
              <Link href="/dashboard">Ask for something</Link>
            </Button>
          </div>
        ) : (
          <ActivityDays items={items} />
        )}
        <LoadMore {...loadMoreProps} />
      </TabsContent>

      <TabsContent value="failed">
        {failed.length === 0 ? (
          <p className="text-muted-foreground text-row">
            {hasNextPage && oldest
              ? `Nothing has failed since ${moment(oldest.at).format("MMMM D")}.`
              : hasNextPage
                ? "Nothing failed in your recent activity."
                : "Nothing has failed."}
          </p>
        ) : (
          <ActivityDays items={failed} />
        )}
        <LoadMore {...loadMoreProps} auto={false} />
      </TabsContent>
    </Tabs>
  );
}
