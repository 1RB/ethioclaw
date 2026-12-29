"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ErrorDisplay } from "~/components/core/error-display";
import { cn } from "~/lib/utils";
import { Spinner } from "~/components/ui/spinner";
import { getEngine } from "../store/engine";
import { isFresh } from "../store/thread-signals";
import { useComposerUi } from "../store/use-composer-ui";
import { useConversation } from "../store/use-conversation";
import { useDailyLimit } from "../store/use-daily-limit";
import { useConversationActions } from "../store/use-conversation-actions";
import { EmptyThread } from "./empty-thread";
import { JumpButton } from "./jump-button";
import { ThreadFooter } from "./thread-footer";
import { ThreadRow } from "./thread-row";
import { getRow, useRowIds } from "./thread-rows";
import { TopBlur } from "./top-blur";
import { ThreadSkeleton } from "./thread.skeleton";
import { useHiddenCards } from "./use-hidden-cards";
import { TODAY_PATH } from "../../shell/screens";
import { useShell } from "../../shell/shell-context";
import { useJumps } from "./use-jumps";
import { useMarkRead } from "./use-mark-read";
import { useScrollKeeper } from "./use-scroll-keeper";
import { WaitingBar } from "./waiting-bar";

/** The messages, and the bar for what waits above or below them. */
export function Thread({ assistantName }: { assistantName: string }) {
  const ids = useRowIds();
  const isLoading = useConversation((state) => state.isLoading);
  const error = useConversation((state) => state.error);
  const hasOlder = useConversation((state) => state.hasOlder);
  const isLoadingOlder = useConversation((state) => state.isLoadingOlder);
  const hasOlderFailed = useConversation((state) => state.hasOlderFailed);
  const isRunning = useConversation(({ run }) => run !== null);
  const { loadOlder } = useConversationActions();

  const checkRef = useRef<() => void>(null);
  const { scrollerRef, contentRef, rowsRef, keeperRef, isAtEnd, isNearTop } =
    useScrollKeeper(() => checkRef.current?.());
  const { hidden, check } = useHiddenCards(keeperRef);

  const lastId = ids[ids.length - 1];
  const isReady = !isLoading && !error;

  // Where the unread ones started when the thread was opened
  const lastReadAt = useConversation((state) => state.lastReadAt);
  const [newId, setNewId] = useState<string | null>();
  if (isReady && newId === undefined) {
    const firstNew = ids.find((id) => {
      const message = getRow(id)?.message;
      return (
        message?.role === "assistant" &&
        lastReadAt &&
        message.createdAt > lastReadAt
      );
    });
    setNewId(firstNew ?? null);
  }
  // Whoever answers has read them
  if (newId && getRow(lastId)?.message.delivery) setNewId(null);

  // How much has come in below since the end was last in sight
  const [seenId, setSeenId] = useState<string>();
  if (isAtEnd && seenId !== lastId) setSeenId(lastId);
  const seenAt = seenId === undefined ? -1 : ids.indexOf(seenId);
  const newCount =
    isAtEnd || seenAt < 0
      ? 0
      : ids
          .slice(seenAt + 1)
          .filter((id) => getRow(id)?.message.role === "assistant").length;

  // From the first message on, a free line keeps new words from starting behind
  // the field. It stays, so that nothing sinks when a reply ends.
  const isOnItsWay = Boolean(getRow(lastId)?.message.delivery);
  const [hasFreeLine, setHasFreeLine] = useState(false);
  if (isReady && !hasFreeLine && (isRunning || isOnItsWay)) {
    setHasFreeLine(true);
  }

  useLayoutEffect(() => {
    checkRef.current = check;
    check();
  }, [check]);

  const openedRef = useRef(false);
  const lastIdRef = useRef<string>(undefined);
  // A row that only grows is left to the keeper, which sees the size change.
  useLayoutEffect(() => {
    const keeper = keeperRef.current;
    if (!keeper) return;

    if (isReady && !openedRef.current && newId !== undefined) {
      openedRef.current = true;
      keeper.open(rowsRef.current?.querySelector("[data-new-line]") ?? null);
      lastIdRef.current = lastId;
      return;
    }

    const isAdded = lastId !== undefined && lastId !== lastIdRef.current;
    lastIdRef.current = lastId;
    if (isAdded && isFresh(lastId)) {
      const last = getRow(lastId)?.message;
      if (last?.delivery) {
        keeper.toEnd();
        return;
      }
      if (last?.role === "assistant") keeper.hold(lastId);
    }
    keeper.keep();
  }, [ids, lastId, isReady, newId, keeperRef, rowsRef]);

  useEffect(() => {
    // Opening the thread passes by the top before it is at the end.
    if (!isReady || !isNearTop || !hasOlder) return;
    // A page can be too low to leave the top, so the next one follows at once.
    if (isLoadingOlder || hasOlderFailed) return;
    if (keeperRef.current?.isNearTop()) void loadOlder();
  }, [
    isReady,
    isNearTop,
    hasOlder,
    isLoadingOlder,
    hasOlderFailed,
    loadOlder,
    keeperRef,
    ids,
  ]);

  useMarkRead(isReady && isAtEnd);
  useJumps(keeperRef, isReady);

  // What is replied to stands there while the thread shows
  const isPeeking = useComposerUi(
    ({ mode }) => mode.type === "reply" && mode.isPeeking,
  );
  const isClosed = useDailyLimit() !== null;
  const { openedDoor } = useShell();
  const isLifted = isPeeking && !isClosed;
  // Today has them in full
  const hasBar = isReady && hidden.length > 0 && openedDoor !== TODAY_PATH;
  const jumpButton = isReady && !isAtEnd && (
    <JumpButton
      newCount={newCount}
      onClick={() => keeperRef.current?.toEnd({ isSmooth: true })}
    />
  );

  return (
    <>
      <div
        className={cn("absolute inset-0", hasBar && "[--waiting-bar:3.5rem]")}
      >
        <div
          ref={scrollerRef}
          role="log"
          aria-live="off"
          aria-label="Messages"
          tabIndex={0}
          className={cn(
            "scroll-pt-chat-header scroll-pb-composer h-full overflow-x-hidden overflow-y-auto overscroll-contain outline-none [overflow-anchor:none]",
            isLifted || hasBar ? "thread-fade-high" : "thread-fade",
            isLifted && hasBar && "[--fade-lift:7rem]",
          )}
        >
          <div
            ref={contentRef}
            className="[&_[data-highlighted]]:ring-ring/50 pt-chat-header pb-composer relative mx-auto flex min-h-full max-w-[46rem] flex-col justify-end overflow-clip px-3 md:px-4 [&_[data-bubble]]:transition-shadow [&_[data-bubble]]:duration-200 [&_[data-highlighted]]:ring-4"
          >
            {hasOlder && (
              <div className="flex h-14 items-center justify-center">
                {hasOlderFailed ? (
                  <button
                    type="button"
                    onClick={() => void loadOlder()}
                    className="press text-muted-foreground text-detail focus-visible:ring-ring h-11 rounded-full px-4 outline-none focus-visible:ring-2"
                  >
                    Couldn&apos;t load older messages.{" "}
                    <span className="text-foreground font-medium">
                      Try again
                    </span>
                  </button>
                ) : (
                  <Spinner className="text-muted-foreground size-5" />
                )}
              </div>
            )}
            {isLoading && <ThreadSkeleton />}
            {error && (
              <div>
                <ErrorDisplay
                  message="Your messages couldn't be loaded. You can still write, and it will be sent."
                  retryText="Try again"
                  onRetry={() => getEngine().retryHistory()}
                />
              </div>
            )}
            {isReady && ids.length === 0 && (
              <EmptyThread assistantName={assistantName} />
            )}
            <div
              ref={rowsRef}
              className={cn(
                "relative shrink-0",
                isLifted ? "pb-16" : hasFreeLine ? "pb-[2.125rem]" : "pb-3",
              )}
            >
              {ids.map((id) => (
                <ThreadRow
                  key={id}
                  id={id}
                  isLast={id === lastId}
                  startsNew={id === newId}
                />
              ))}
              <ThreadFooter />
            </div>
          </div>
        </div>
        <TopBlur />
        {jumpButton && !hasBar && (
          <div
            className={cn(
              "bottom-composer pointer-events-none absolute inset-x-0 z-20 mx-auto mb-3 flex max-w-[46rem] justify-end px-3 md:px-4",
              isLifted && "-translate-y-12",
            )}
          >
            {jumpButton}
          </div>
        )}
      </div>
      {hasBar && (
        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-(--composer) z-20 mx-auto flex w-full max-w-[46rem] items-center gap-2 px-3 pb-2 md:px-4",
            isLifted && "-translate-y-12",
          )}
        >
          <WaitingBar cards={hidden} />
          {jumpButton}
        </div>
      )}
    </>
  );
}
