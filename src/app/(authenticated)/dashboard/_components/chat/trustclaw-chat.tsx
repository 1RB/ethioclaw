"use client";

import { useCallback, useMemo } from "react";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { ChatView } from "./chat-view";
import { toUIMessage } from "./to-ui-message";
import { EthioClawChatSkeleton } from "./trustclaw-chat.skeleton";

export function EthioClawChat() {
  const {
    data,
    refetch,
    error,
    hasNextPage,
    isFetchedAfterMount,
    isFetchingNextPage,
    isFetching,
    fetchNextPage,
  } = trpc.trustclaw.getHistory.useInfiniteQuery(
    { limit: 10 },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      refetchOnMount: "always",
    },
  );
  const streaming = trpc.trustclaw.getStreamingMessage.useQuery(undefined, {
    refetchOnMount: "always",
  });

  const history = useMemo(
    () =>
      [...(data?.pages ?? [])]
        .reverse()
        .flatMap((page) => page.messages.map(toUIMessage))
        // A reply that is still running, or was stopped, is stored empty.
        .filter((message) => message.parts.length > 0),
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
      streamId={streaming.data?.messageId ?? null}
      isSynced={isFetchedAfterMount && streaming.isFetchedAfterMount}
      onLoadOlder={handleLoadOlder}
      isLoadingOlder={isFetchingNextPage}
    />
  );
}
