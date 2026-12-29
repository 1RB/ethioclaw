"use client";

import { useEffect, useRef } from "react";
import { trpc } from "~/clients/trpc";
import { showTrpcErrorToast } from "~/components/core/toast-notifications";
import { useShell } from "../../shell/shell-context";
import { useCloseWatcher } from "../actions/use-close-watcher";
import { useComposerUi } from "../store/use-composer-ui";
import { useConversationActions } from "../store/use-conversation-actions";
import { NO_SEARCH, useSearchState } from "../store/use-search-state";
import { useDebounced } from "./use-debounced";

const MIN_QUERY = 2;

/** What someone looks for, what was found, and which match the thread shows. */
export function useMessageSearch() {
  const { jumpTo } = useConversationActions();
  const inputRef = useRef<HTMLInputElement>(null);
  const { typed, picked } = useSearchState();
  const { isThreadCovered, closeAll } = useShell();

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
    return () => {
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, []);

  // Opened from a door, the thread may still be on its way back
  useEffect(() => {
    if (isThreadCovered) return;
    // Turned to the other view with a match in sight, the field stays out of it
    if (useSearchState.getState().picked === null) inputRef.current?.focus();
  }, [isThreadCovered]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const { key, metaKey, ctrlKey, shiftKey, altKey } = event;
      if (key.toLowerCase() !== "k" || shiftKey || altKey) return;
      if (metaKey === ctrlKey) return;
      event.preventDefault();
      inputRef.current?.select();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const close = () => {
    useComposerUi.setState({ isSearchOpen: false });
    useSearchState.setState(NO_SEARCH);
  };
  useCloseWatcher(!isThreadCovered, close);

  const type = (text: string) =>
    useSearchState.setState({ typed: text, picked: null });

  /** False if there is no such match. */
  const goTo = (index: number): boolean => {
    const hit = hits[index];
    if (!hit) return false;
    useSearchState.setState({ picked: index });
    if (index >= hits.length - 2 && search.hasNextPage) {
      void search.fetchNextPage();
    }
    if (isThreadCovered) closeAll();
    jumpTo({ messageId: hit.messageId, bubbleKey: "" }).catch(
      showTrpcErrorToast,
    );
    return true;
  };

  const total = `${hits.length}${search.hasNextPage ? "+" : ""}`;

  return {
    inputRef,
    /** Such as "12 found" or "3 of 12", or null if nothing was. */
    position:
      hits.length === 0
        ? null
        : picked === null
          ? `${total} found`
          : `${picked + 1} of ${total}`,
    typed,
    type,
    query,
    canSearch,
    search,
    hits,
    picked,
    goTo,
    close,
  };
}

export type MessageSearch = ReturnType<typeof useMessageSearch>;
