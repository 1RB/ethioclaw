"use client";

import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { LoadMore } from "../../activity/_components/load-more";
import { TaskListSkeleton } from "./task-list.skeleton";
import { TaskRow } from "./task-row";

export function TaskList() {
  const {
    data,
    isLoading,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = trpc.trustclaw.getCronJobs.useInfiniteQuery(
    { limit: 100 },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      // Chat can schedule tasks while this screen is closed.
      refetchOnMount: "always",
      refetchInterval: (query) =>
        query.state.data?.pages.some((page) =>
          page.items.some((task) => task.lockedAt !== null),
        )
          ? 5_000
          : false,
    },
  );
  const tasks = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section>
      <h2 className="text-base">Scheduled tasks</h2>
      <p className="text-muted-foreground mt-1 mb-4 max-w-prose text-sm">
        Exact times need a host that checks every minute. The default Vercel
        Hobby setup checks once a day, around midnight UTC, so tasks there can
        run hours late.
      </p>
      {isLoading ? (
        <TaskListSkeleton />
      ) : error && !data ? (
        <ErrorDisplay
          message="Your scheduled tasks couldn't be loaded."
          retryText="Try again"
          onRetry={() => void refetch()}
        />
      ) : tasks.length === 0 ? (
        <p className="border-border text-muted-foreground border-t py-6 text-sm">
          Nothing is scheduled. Turn on the morning brief, or start from one of
          the examples above.
        </p>
      ) : (
        <ul className="divide-border border-border divide-y border-t">
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} />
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
