"use client";

import { useEffect, useRef } from "react";
import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { useConversation } from "../conversation/store/use-conversation";
import { focusRegion } from "../shell/focus-region";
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

  // Its buttons go once it is decided, and the focus with them
  const cardRef = useRef<HTMLElement>(null);
  const isDecidedHereRef = useRef(false);
  const isPending = status === "pending";
  useEffect(() => {
    if (isPending || !isDecidedHereRef.current) return;
    isDecidedHereRef.current = false;
    if (document.activeElement !== document.body) return;
    focusRegion(cardRef.current);
  }, [isPending]);

  if (isLoading) {
    return (
      <ApprovalCardSkeleton
        isDecided={liveStatus !== undefined && liveStatus !== "pending"}
      />
    );
  }
  if (!data) {
    return (
      <div className="border-border bg-card text-row rounded-panel flex w-full flex-wrap items-center justify-between gap-3 border p-4">
        <p className="text-muted-foreground">
          This request couldn&apos;t be loaded.
        </p>
        <Button variant="outline" size="fit" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <article
      ref={cardRef}
      aria-label={data.title}
      data-decided={isPending ? undefined : ""}
      className={cn(
        "border-border bg-card rounded-panel focus-visible:ring-ring @container w-full min-w-0 border px-4 outline-none focus-visible:ring-2",
        isPending ? "py-4" : "py-3",
      )}
    >
      {isPending ? (
        <PendingApproval
          approval={data}
          onDecide={() => {
            isDecidedHereRef.current = true;
          }}
          onDecided={onDecided}
        />
      ) : (
        <DecidedApproval approval={data} />
      )}
    </article>
  );
}
