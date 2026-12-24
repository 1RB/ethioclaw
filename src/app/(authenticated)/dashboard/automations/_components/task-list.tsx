"use client";

import moment from "moment";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { useRemovedIds } from "../../_components/undo/use-removed-ids";
import { LoadMore } from "../../activity/_components/load-more";
import { TaskListSkeleton } from "./task-list.skeleton";
import { TaskRow } from "./task-row";

/** From UTC to the time on this device. */
function formatCheck(dailyCheck: string): string {
  return moment.utc(dailyCheck, "HH:mm").local().format("h:mm A");
}

interface TaskListProps {
  /** See `getDailyCheck`. */
  dailyCheck: string | null;
}

export function TaskList({ dailyCheck }: TaskListProps) {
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
  const tasks = (data?.pages.flatMap((page) => page.items) ?? []).filter(
    ({ id }) => !removedIds.has(id),
  );

  return (
    <section>
      <h2 className="text-section">Scheduled tasks</h2>
      <p className="text-muted-foreground text-row mt-1 mb-4 max-w-prose">
        {dailyCheck
          ? `Due tasks run once a day, at about ${formatCheck(dailyCheck)} your time. The times below are when each one will really run.`
          : "What your assistant does by itself, and when."}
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
        <p className="border-border text-muted-foreground text-row border-t py-6">
          Nothing is scheduled. Turn on the morning brief, or start from one of
          the examples above.
        </p>
      ) : (
        <ul className="divide-border border-border divide-y border-t">
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} dailyCheck={dailyCheck} />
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
