"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { ChatView } from "./chat-view";
import { toUIMessage } from "./to-ui-message";
import { EthioClawChatSkeleton } from "./trustclaw-chat.skeleton";

const RUNNING_REFETCH_MS = 4_000;

export function EthioClawChat() {
  const {
    data,
    refetch,
    error,
    hasNextPage,
    isFetchingNextPage,
    isFetching,
    fetchNextPage,
  } = trpc.trustclaw.getHistory.useInfiniteQuery(
    { limit: 10 },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      refetchOnMount: false,
      // A reply that can't be followed as it streams is caught up with instead.
      refetchInterval: ({ state }) =>
        state.data?.pages[0]?.messages.some((m) => m.runStatus === "running")
          ? RUNNING_REFETCH_MS
          : false,
    },
  );
  const { data: run, refetch: refetchRun } =
    trpc.trustclaw.getStreamingMessage.useQuery(undefined, {
      refetchOnMount: false,
    });

  // Both are fetched anew for every visit. `isFetchedAfterMount` can't tell: it
  // counts fetches, and hydrating a prefetched query sets that count back.
  const [isSynced, setIsSynced] = useState(false);
  useEffect(() => {
    let isCurrent = true;
    void Promise.all([refetch(), refetchRun()]).then(() => {
      if (isCurrent) setIsSynced(true);
    });
    return () => {
      isCurrent = false;
    };
  }, [refetch, refetchRun]);

  const history = useMemo(
    () =>
      [...(data?.pages ?? [])]
        .reverse()
        .flatMap((page) => page.messages)
        // An empty reply is only worth showing to say what became of it, and
        // only to a message the user sent themselves.
        .filter(
          ({ content, runStatus, source }) =>
            !Array.isArray(content) ||
            content.length > 0 ||
            (runStatus !== "complete" && source !== "cron"),
        )
        .map(toUIMessage),
    [data],
  );

  const handleLoadOlder = useCallback(() => {
    if (hasNextPage && !isFetching) void fetchNextPage();
  }, [hasNextPage, isFetching, fetchNextPage]);

  if (!data) {
    return error ? (
      <ErrorDisplay
        message="Your conversation couldn't be loaded."
        retryText="Try again"
        onRetry={() => void refetch()}
      />
    ) : (
      <EthioClawChatSkeleton />
    );
  }

  return (
    <ChatView
      history={history}
      run={run ?? null}
      isSynced={isSynced}
      onLoadOlder={handleLoadOlder}
      isLoadingOlder={isFetchingNextPage}
    />
  );
}
