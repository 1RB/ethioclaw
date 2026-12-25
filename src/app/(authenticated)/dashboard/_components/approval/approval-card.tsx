"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import {
  isNewCard,
  noteKnownCards,
} from "../conversation/store/thread-signals";
import { useConversation } from "../conversation/store/use-conversation";
import { noteCardOnScreen } from "../conversation/thread/cat-card";
import { focusRegion } from "../shell/focus-region";
import { ApprovalCat } from "./approval-cat";
import { ApprovalCardSkeleton } from "./approval-card.skeleton";
import type { CardStep } from "./card-step";
import { DecidedApproval } from "./decided-approval";
import { PendingApproval } from "./pending-approval";
import type { Decision } from "./use-decide-approval";

interface ApprovalCardProps {
  id: string;
  /** The cat sits on the newest request of the thread. */
  hasCat?: boolean;
  onDecided?: (decision: Decision) => void;
}

/** A request, from waiting until it was sent, skipped or didn't work. */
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

  const [step, setStep] = useState<CardStep>("waiting");
  // From now on the cat is simply there, also if it comes back to this card
  useEffect(() => {
    if (status) noteKnownCards([id]);
  }, [id, status]);
  // Before the cat moves on to the next card, this one is drawn as decided
  useLayoutEffect(() => {
    if (status) noteCardOnScreen(id, isPending);
  }, [id, status, isPending]);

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

  const isCatHere = hasCat && isPending;

  return (
    <div>
      <ApprovalCat
        approval={data}
        step={step}
        isHere={isCatHere}
        hasEntrance={isNewCard(id)}
      />
      <article
        ref={cardRef}
        aria-label={data.title}
        className={cn(
          "border-border bg-card rounded-panel focus-visible:ring-ring in-data-highlighted:ring-ring/50 @container w-full min-w-0 border p-4 transition-shadow duration-200 outline-none focus-visible:ring-2 in-data-highlighted:ring-4",
          // The paw reaches into it
          isCatHere && "pt-6",
        )}
      >
        {data.status === "pending" ? (
          <PendingApproval
            approval={data}
            onDecide={() => {
              isDecidedHereRef.current = true;
            }}
            onDecided={onDecided}
            onStep={setStep}
          />
        ) : (
          <DecidedApproval approval={data} />
        )}
      </article>
    </div>
  );
}
