"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { Button } from "~/components/ui/button";
import { showTrpcErrorToast } from "~/components/core/toast-notifications";
import { useCloseWatcher } from "../actions/use-close-watcher";
import { useComposerUi } from "../store/use-composer-ui";
import { useConversationActions } from "../store/use-conversation-actions";
import { SearchHit } from "./search-hit";
import { SearchPanelSkeleton } from "./search-panel.skeleton";
import { useDebounced } from "./use-debounced";

const MIN_QUERY = 2;
const MAX_QUERY = 100;

/**
 * A search bar in place of the header. The matches cover the thread until one is
 * picked. Then the thread shows it, and the arrows step through the rest.
 */
export function SearchPanel() {
  const { jumpTo } = useConversationActions();
  const inputRef = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState("");
  const [picked, setPicked] = useState<number | null>(null);
  const [isListOpen, setIsListOpen] = useState(true);

  const query = useDebounced(typed.trim(), 200);
  const canSearch = query.length >= MIN_QUERY;
  const search = trpc.conversation.search.useInfiniteQuery(
    { query },
    {
      enabled: canSearch,
      getNextPageParam: ({ nextCursor }) => nextCursor,
      placeholderData: (previous) => previous,
      staleTime: 0,
    },
  );
  const hits = canSearch
    ? (search.data?.pages.flatMap((page) => page.hits) ?? [])
    : [];

  useEffect(() => {
    const before =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    inputRef.current?.focus();
    return () => {
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, []);

  const close = () => useComposerUi.setState({ isSearchOpen: false });
  useCloseWatcher(true, close);

  const goTo = async (index: number) => {
    const hit = hits[index];
    if (!hit) return;
    setPicked(index);
    setIsListOpen(false);
    // The keyboard would cover half of what was just found.
    inputRef.current?.blur();
    if (index >= hits.length - 2 && search.hasNextPage) {
      void search.fetchNextPage();
    }
    try {
      await jumpTo({ messageId: hit.messageId, bubbleKey: "" });
    } catch (error) {
      showTrpcErrorToast(error);
    }
  };

  const hasOlder = picked !== null && picked < hits.length - 1;
  const hasNewer = picked !== null && picked > 0;

  return (
    <div
      role="search"
      aria-label="Search this conversation"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
      className={`bg-background absolute inset-x-0 top-0 z-30 flex flex-col transition-opacity duration-120 starting:opacity-0 ${isListOpen ? "bottom-0" : ""}`}
    >
      <div className="pt-safe border-border shrink-0 border-b">
        <form
          className="flex h-13 items-center gap-1 pr-1 pl-3"
          onSubmit={(event) => {
            event.preventDefault();
            void goTo(isListOpen ? 0 : (picked ?? -1) + 1);
          }}
        >
          <Search
            aria-hidden
            className="text-muted-foreground size-5 shrink-0"
          />
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={MAX_QUERY}
            value={typed}
            onChange={({ target }) => {
              setTyped(target.value);
              setPicked(null);
              setIsListOpen(true);
            }}
            onFocus={() => setIsListOpen(true)}
            placeholder="Search messages"
            aria-label="Search messages"
            className="text-bubble placeholder:text-muted-foreground h-11 min-w-0 flex-1 bg-transparent px-2 outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {picked !== null && (
            <>
              <p
                role="status"
                className="text-muted-foreground text-detail shrink-0 tabular-nums"
              >
                {picked + 1} of {hits.length}
                {search.hasNextPage && "+"}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="icon-touch"
                aria-label="Older match"
                disabled={!hasOlder}
                onClick={() => void goTo(picked + 1)}
              >
                <ChevronUp />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-touch"
                aria-label="Newer match"
                disabled={!hasNewer}
                onClick={() => void goTo(picked - 1)}
              >
                <ChevronDown />
              </Button>
            </>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-touch"
            aria-label="Close search"
            onClick={close}
          >
            <X />
          </Button>
        </form>
      </div>

      {isListOpen && (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto max-w-[44rem] p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
            {canSearch && search.isLoading && <SearchPanelSkeleton />}
            {canSearch && search.isError && hits.length === 0 && (
              <ErrorDisplay
                message="The search didn't work."
                retryText="Try again"
                onRetry={() => void search.refetch()}
              />
            )}
            {canSearch && search.isSuccess && hits.length === 0 && (
              <p
                role="status"
                className="text-muted-foreground text-row px-3 py-8 text-center break-words"
              >
                No messages with “{query}”
              </p>
            )}
            {hits.length > 0 && (
              <ul aria-label="Matches">
                {hits.map((hit, index) => (
                  <li key={hit.messageId}>
                    <SearchHit
                      hit={hit}
                      query={query}
                      isCurrent={index === picked}
                      onPick={() => void goTo(index)}
                    />
                  </li>
                ))}
              </ul>
            )}
            {search.hasNextPage && hits.length > 0 && (
              <Button
                variant="ghost"
                size="touch"
                className="w-full"
                disabled={search.isFetchingNextPage}
                onClick={() => void search.fetchNextPage()}
              >
                {search.isFetchingNextPage ? "Loading…" : "Show older matches"}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
