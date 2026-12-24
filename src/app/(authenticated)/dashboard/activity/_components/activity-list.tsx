"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import moment from "moment";
import Link from "next/link";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { Button } from "~/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { ActivityDays } from "./activity-days";
import { ActivityListSkeleton } from "./activity-list.skeleton";
import { LoadMore } from "./load-more";
import { PendingApprovals } from "./pending-approvals";

type Filter = "all" | "attention";

export function ActivityList() {
  const [filter, setFilter] = useState<Filter>("all");
  const { data: approvals } = trpc.assistant.listApprovals.useQuery();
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
  const waiting = approvals?.length ?? 0;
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
        if (value === "all" || value === "attention") setFilter(value);
      }}
      className="gap-6"
    >
      <TabsList className="h-11! sm:h-9!">
        <TabsTrigger value="all" className="px-4">
          All
        </TabsTrigger>
        <TabsTrigger value="attention" className="px-4">
          Waiting or failed
        </TabsTrigger>
      </TabsList>

      <TabsContent value="all">
        {waiting > 0 && (
          <Button
            variant="ghost"
            className="text-signal hover:text-signal -mx-3 mb-4 h-11 px-3"
            onClick={() => setFilter("attention")}
          >
            {waiting === 1
              ? "1 request is waiting for you"
              : `${waiting} requests are waiting for you`}
            <ChevronRight />
          </Button>
        )}
        {items.length === 0 && !hasNextPage ? (
          <div className="border-border border-t py-10">
            <h2 className="text-base">No activity yet</h2>
            <p className="text-muted-foreground mt-1 max-w-prose text-sm">
              When your assistant uses an app, saves a memory or runs a
              scheduled task, it shows up here.
            </p>
            <Button asChild variant="outline" className="mt-4 h-11 sm:h-9">
              <Link href="/dashboard/chat">Ask for something</Link>
            </Button>
          </div>
        ) : (
          <ActivityDays items={items} />
        )}
        <LoadMore {...loadMoreProps} />
      </TabsContent>

      <TabsContent value="attention" className="space-y-10">
        <section>
          <h2 className="mb-3 text-base">Waiting for you</h2>
          <PendingApprovals />
        </section>
        <section>
          <h2 className="text-base">Failed</h2>
          {failed.length === 0 ? (
            <p className="text-muted-foreground mt-3 text-sm">
              {hasNextPage && oldest
                ? `Nothing has failed since ${moment(oldest.at).format("MMMM D")}.`
                : hasNextPage
                  ? "Nothing failed in your recent activity."
                  : "Nothing has failed."}
            </p>
          ) : (
            <div className="mt-4">
              <ActivityDays items={failed} />
            </div>
          )}
          <LoadMore {...loadMoreProps} auto={false} />
        </section>
      </TabsContent>
    </Tabs>
  );
}
