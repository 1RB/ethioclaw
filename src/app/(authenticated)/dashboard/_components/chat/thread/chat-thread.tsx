"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { UIMessage } from "@ai-sdk/react";
import type { ChatStatus } from "ai";
import { ArrowDown } from "lucide-react";
import { Virtuoso } from "react-virtuoso";
import type { Components, VirtuosoHandle } from "react-virtuoso";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { getApprovalIds } from "../get-approval-ids";
import { isBusy } from "../is-busy";
import type { ThreadActions, ThreadContext } from "./thread-context";
import { ThreadFooter } from "./thread-footer";
import { ThreadHeader } from "./thread-header";
import { ThreadRow } from "./thread-row";

const START_INDEX = 100_000;
const BOTTOM_THRESHOLD = 50;
const FOLLOW_THRESHOLD = 8;

// Defined once: a new object here would remount the header and footer.
const COMPONENTS: Components<UIMessage, ThreadContext> = {
  Header: ThreadHeader,
  Footer: ThreadFooter,
};

function renderRow(_index: number, message: UIMessage, context: ThreadContext) {
  const isLast = message.id === context.lastMessage?.id;

  return (
    <ThreadRow
      message={message}
      isLast={isLast}
      isLive={isLast && isBusy(context.status)}
      hiddenApprovals={getApprovalIds(message)
        .filter((id) => context.approvalOwners.get(id) !== message.id)
        .join(",")}
      onDecided={context.onDecided}
      onKeepGoing={context.onKeepGoing}
      onOpenDetails={context.onOpenDetails}
    />
  );
}

interface ChatThreadProps extends ThreadActions {
  messages: UIMessage[];
  status: ChatStatus;
  onLoadOlder: () => void;
  isLoadingOlder: boolean;
}

export function ChatThread({
  messages,
  status,
  onLoadOlder,
  isLoadingOlder,
  onDecided,
  onKeepGoing,
  onOpenDetails,
}: ChatThreadProps) {
  const virtuosoRef = useRef<VirtuosoHandle>(null);
  const [atBottom, setAtBottom] = useState(true);
  const busy = isBusy(status);
  const lastMessage = messages[messages.length - 1];

  // Virtuoso keeps the scroll position when older messages are prepended if
  // firstItemIndex drops by the same count.
  const originIdRef = useRef<string | undefined>(undefined);
  let prependedCount = messages.findIndex((m) => m.id === originIdRef.current);
  if (prependedCount === -1) {
    originIdRef.current = messages[0]?.id;
    prependedCount = 0;
  }

  const approvalOwners = useMemo(() => {
    const owners = new Map<string, string>();
    for (const message of messages) {
      for (const id of getApprovalIds(message)) owners.set(id, message.id);
    }
    return owners;
  }, [messages]);

  // Stay with the newest text until the reader scrolls up.
  const isFollowingRef = useRef(true);
  // After opening, sending or deciding, stay pinned to the end until they touch
  // the thread, so rows being measured and cards loading can't push it away.
  const hasInteractedRef = useRef(false);
  const pinToEnd = useCallback(() => {
    isFollowingRef.current = true;
    hasInteractedRef.current = false;
  }, []);

  const handleDecided = useCallback<ThreadActions["onDecided"]>(
    (decision) => {
      // The outcome lands at the end, whatever they were looking at.
      pinToEnd();
      onDecided(decision);
    },
    [onDecided, pinToEnd],
  );

  const context = useMemo<ThreadContext>(
    () => ({
      status,
      lastMessage,
      approvalOwners,
      isLoadingOlder,
      onDecided: handleDecided,
      onKeepGoing,
      onOpenDetails,
    }),
    [
      status,
      lastMessage,
      approvalOwners,
      isLoadingOlder,
      handleDecided,
      onKeepGoing,
      onOpenDetails,
    ],
  );

  const lastTopRef = useRef(0);
  const handleInteraction = () => {
    hasInteractedRef.current = true;
  };

  const scrollToEnd = useCallback((behavior: "auto" | "smooth") => {
    requestAnimationFrame(() => {
      if (!isFollowingRef.current) return;
      virtuosoRef.current?.scrollTo({ top: Number.MAX_SAFE_INTEGER, behavior });
    });
  }, []);

  const handleScroll = (e: React.UIEvent<HTMLElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    const distance = scrollHeight - scrollTop - clientHeight;
    const isUserScroll = hasInteractedRef.current;
    if (distance <= FOLLOW_THRESHOLD) isFollowingRef.current = true;
    else if (isUserScroll && scrollTop < lastTopRef.current)
      isFollowingRef.current = false;
    lastTopRef.current = scrollTop;
  };

  const lastId = lastMessage?.id;
  const lastRole = lastMessage?.role;
  const seenLastIdRef = useRef(lastId);
  useEffect(() => {
    if (seenLastIdRef.current === lastId) return;
    seenLastIdRef.current = lastId;
    if (lastRole === "user") pinToEnd();
    if (isFollowingRef.current) scrollToEnd("smooth");
  }, [lastId, lastRole, pinToEnd, scrollToEnd]);

  const handleScrollToBottom = () => {
    isFollowingRef.current = true;
    virtuosoRef.current?.scrollToIndex({
      index: "LAST",
      align: "end",
      behavior: "smooth",
    });
  };

  return (
    <div className="relative h-full">
      <Virtuoso<UIMessage, ThreadContext>
        ref={virtuosoRef}
        role="region"
        aria-label="Conversation"
        className="overscroll-contain"
        data={messages}
        context={context}
        components={COMPONENTS}
        itemContent={renderRow}
        computeItemKey={(_index, message) => message.id}
        firstItemIndex={START_INDEX - prependedCount}
        initialTopMostItemIndex={{ index: "LAST", align: "end" }}
        startReached={onLoadOlder}
        onScroll={handleScroll}
        onWheel={handleInteraction}
        onPointerDown={handleInteraction}
        onKeyDown={handleInteraction}
        atBottomStateChange={setAtBottom}
        atBottomThreshold={BOTTOM_THRESHOLD}
        totalListHeightChanged={() => {
          if (busy || !hasInteractedRef.current) scrollToEnd("auto");
        }}
        increaseViewportBy={{ top: 400, bottom: 200 }}
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Scroll to the latest message"
        tabIndex={atBottom ? -1 : 0}
        aria-hidden={atBottom}
        onClick={handleScrollToBottom}
        className={cn(
          "dark:bg-popover absolute bottom-3 left-1/2 size-11 -translate-x-1/2 rounded-full shadow-sm transition-opacity duration-150 md:size-9",
          atBottom && "pointer-events-none opacity-0",
        )}
      >
        <ArrowDown />
      </Button>
    </div>
  );
}
