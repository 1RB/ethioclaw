"use client";

import { useEffect, useLayoutEffect } from "react";
import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import {
  isNewCard,
  noteKnownCards,
} from "../conversation/store/thread-signals";
import { useConversation } from "../conversation/store/use-conversation";
import { noteCardOnScreen } from "../conversation/thread/cat-card";
import { ApprovalCardSkeleton } from "./approval-card.skeleton";
import { ApprovalRequest } from "./approval-request";
import type { Decision } from "./use-decide-approval";

interface ApprovalCardProps {
  id: string;
  /** The cat sits on the newest request of the thread. */
  hasCat?: boolean;
  onDecided?: (decision: Decision) => void;
}

/** A request by its id. In a running conversation it is loaded before it is shown. */
export function ApprovalCard({
  id,
  hasCat = false,
  onDecided,
}: ApprovalCardProps) {
  const { data, isLoading, refetch } = trpc.assistant.getApproval.useQuery(
    { id },
    {
      refetchInterval: (query) =>
        query.state.data?.status === "executing" ? 2_000 : false,
    },
  );

  // It may be decided on another device, or withdrawn by an edited message
  const liveStatus = useConversation(({ cards }) => cards[id]?.status);
  const status = data?.status;
  useEffect(() => {
    if (status && liveStatus && liveStatus !== status) void refetch();
  }, [liveStatus, status, refetch]);

  // From now on the cat is simply there, also if it comes back to this card
  useEffect(() => {
    if (status) noteKnownCards([id]);
  }, [id, status]);
  // Before the cat moves on to the next card, this one is drawn as decided
  useLayoutEffect(() => {
    if (status) noteCardOnScreen(id, status === "pending");
  }, [id, status]);

  if (isLoading) return <ApprovalCardSkeleton hasCat={hasCat} />;
  if (!data) {
    return (
      <div className="border-border text-row rounded-panel flex w-full flex-wrap items-center justify-between gap-3 border p-4">
        <p className="text-muted-foreground">
          This request couldn&apos;t be loaded.
        </p>
        <Button variant="outline" size="touch" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <ApprovalRequest
      approval={data}
      hasCat={hasCat}
      isNew={isNewCard(id)}
      onDecided={onDecided}
    />
  );
}
