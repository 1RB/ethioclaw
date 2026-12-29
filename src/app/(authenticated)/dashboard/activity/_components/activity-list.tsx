"use client";

import { useState } from "react";
import moment from "moment-timezone";
import Link from "next/link";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { Button } from "~/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { useDisplayTimezone } from "../../_components/today/use-display-timezone";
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

  const { data: overview } = trpc.assistant.getOverview.useQuery();
  const timezone = useDisplayTimezone(overview?.timezone ?? "UTC");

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

  const entries = data?.pages.flatMap((page) => page.items) ?? [];
  // It didn't do these yet, and WaitingLink says so
  const items = entries.filter(({ outcome }) => outcome !== "held");
  const failed = items.filter(
    ({ outcome }) => outcome === "failed" || outcome === "interrupted",
  );
  const oldest = entries.at(-1);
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
      {items.length > 0 && (
        <TabsList className="h-12.5! p-0.5! pointer-fine:h-9!">
          <TabsTrigger value="all" className="px-[min(1rem,5vw)]">
            All
          </TabsTrigger>
          <TabsTrigger value="failed" className="px-[min(1rem,5vw)]">
            Failed
          </TabsTrigger>
        </TabsList>
      )}

      <TabsContent value="all">
        {items.length === 0 && !hasNextPage ? (
          <div>
            <h2 className="text-section">No activity yet</h2>
            <p className="text-muted-foreground text-row mt-1 max-w-prose">
              When your assistant uses an app, saves a memory or runs a
              scheduled task, it shows up here.
            </p>
            <Button asChild variant="outline" size="fit" className="mt-4">
              <Link href="/dashboard">Ask for something</Link>
            </Button>
          </div>
        ) : (
          <ActivityDays items={items} timezone={timezone} />
        )}
        <LoadMore {...loadMoreProps} />
      </TabsContent>

      <TabsContent value="failed">
        {failed.length === 0 ? (
          <p className="text-muted-foreground text-row">
            {hasNextPage && oldest
              ? `Nothing has failed since ${moment.tz(oldest.at, timezone).format("D MMMM")}.`
              : hasNextPage
                ? "Nothing failed in your recent activity."
                : "Nothing has failed."}
          </p>
        ) : (
          <ActivityDays items={failed} timezone={timezone} />
        )}
        <LoadMore {...loadMoreProps} auto={false} />
      </TabsContent>
    </Tabs>
  );
}
