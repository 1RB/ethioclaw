"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { trpc } from "~/clients/trpc";
import { LoadMore } from "../../activity/_components/load-more";
import { cn } from "~/lib/utils";
import { DoorSection } from "../shell/door-section";
import { ROW_SURFACE } from "../shell/row-surface";
import { useOpenRow } from "../shell/use-open-row";
import { useRowRef } from "../shell/use-row-ref";
import { useRemovedIds } from "../undo/use-removed-ids";
import { usePrefill } from "../use-prefill";
import { TODAY_PATH } from "../shell/screens";
import { useIsShown } from "../use-is-shown";
import { BriefOffer } from "./brief-offer";
import { getTaskRowId } from "./get-task-row-id";
import { SectionError } from "./section-error";
import { ShowMoreButton } from "./show-more-button";
import { TaskRow } from "./task-row";

const INITIAL_COUNT = 5;

interface LaterProps {
  /** See `getDailyCheck`. */
  dailyCheck: string | null;
  now: number;
  timezone: string;
}

/** What the assistant will do by itself, and when. */
export function Later({ dailyCheck, now, timezone }: LaterProps) {
  const isShown = useIsShown(TODAY_PATH);
  const openId = useOpenRow((state) => state.openId);
  const [showAll, setShowAll] = useState(false);
  const prefill = usePrefill();
  const ref = useRowRef<HTMLDivElement>("later");
  const removedIds = useRemovedIds(({ ids }) => ids);
  const {
    data,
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
      refetchOnWindowFocus: "always",
      refetchInterval: (query) =>
        !isShown
          ? false
          : query.state.data?.pages.some((page) =>
                page.items.some((task) => task.lockedAt !== null),
              )
            ? 5_000
            : 60_000,
    },
  );

  if (!data) {
    return error ? (
      <SectionError
        message="Your tasks couldn't be loaded."
        onRetry={() => void refetch()}
      />
    ) : null;
  }

  const all = data.pages
    .flatMap((page) => page.items)
    .filter(({ id }) => !removedIds.has(id));
  // Those that are off come last, whatever their time was
  const tasks = [
    ...all.filter(({ enabled }) => enabled),
    ...all.filter(({ enabled }) => !enabled),
  ];
  // Also not while its deletion can be undone
  const hasBriefTask = data.pages.some((page) =>
    page.items.some(({ kind }) => kind === "brief"),
  );
  // A switch can move the open row down the list
  const isFurtherDown = tasks
    .slice(INITIAL_COUNT)
    .some((task) => openId === getTaskRowId(task));
  const isAll = showAll || isFurtherDown;
  const shown = isAll ? tasks : tasks.slice(0, INITIAL_COUNT);

  return (
    <div ref={ref} className="scroll-mt-4">
      <DoorSection title="Scheduled">
        <ul>
          {shown.map((task) => (
            <li key={task.id}>
              <TaskRow
                task={task}
                dailyCheck={dailyCheck}
                now={now}
                timezone={timezone}
              />
            </li>
          ))}
          {!hasBriefTask && !hasNextPage && (
            <li>
              <BriefOffer />
            </li>
          )}
        </ul>
        {tasks.length > INITIAL_COUNT && !isFurtherDown && (
          <ShowMoreButton
            hiddenCount={tasks.length - INITIAL_COUNT}
            isExpanded={showAll}
            onToggle={() => setShowAll(!showAll)}
          />
        )}
        {isAll && (
          <LoadMore
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            isFetchNextPageError={isFetchNextPageError}
            onLoadMore={() => void fetchNextPage()}
          />
        )}
        <button
          type="button"
          onClick={() => prefill("Remind me to ")}
          className={cn(ROW_SURFACE, "text-muted-foreground")}
        >
          <Plus aria-hidden className="size-4 shrink-0" />
          Add a reminder
        </button>
      </DoorSection>
    </div>
  );
}
