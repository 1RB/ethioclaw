"use client";

import { useEffect } from "react";
import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { useConversation } from "../conversation/store/use-conversation";
import { ApprovalCardSkeleton } from "./approval-card.skeleton";
import { DecidedApproval } from "./decided-approval";
import { PendingApproval } from "./pending-approval";
import type { Decision } from "./use-decide-approval";

interface ApprovalCardProps {
  id: string;
  onDecided?: (decision: Decision) => void;
}

/** A request, from waiting until it was sent, skipped or didn't work. */
export function ApprovalCard({ id, onDecided }: ApprovalCardProps) {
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

  if (isLoading) return <ApprovalCardSkeleton />;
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
    <article
      aria-label={data.title}
      className="border-border bg-card rounded-panel @container w-full min-w-0 border p-4"
    >
      {data.status === "pending" ? (
        <PendingApproval approval={data} onDecided={onDecided} />
      ) : (
        <DecidedApproval approval={data} />
      )}
    </article>
  );
}
