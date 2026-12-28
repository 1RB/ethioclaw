"use client";

import { useState } from "react";
import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { ApprovalCard } from "../approval/approval-card";
import { DoorSection } from "../shell/door-section";
import { TODAY_PATH } from "../shell/screens";
import { useIsShown } from "../use-is-shown";
import { SectionError } from "./section-error";
import { useShowInThread } from "./use-show-in-thread";
import { WaitingRow } from "./waiting-row";

const INITIAL_COUNT = 3;

interface WaitingProps {
  now: number;
  timezone: string;
}

/** The card itself stays in the conversation, so that a request exists once. */
export function Waiting({ now, timezone }: WaitingProps) {
  const isShown = useIsShown(TODAY_PATH);
  const [isExpanded, setIsExpanded] = useState(false);
  // Requests from before replies were recorded have no place in the thread
  const [decidedHere, setDecidedHere] = useState<string[]>([]);
  const show = useShowInThread();
  const { data, error, refetch } = trpc.assistant.listApprovals.useQuery(
    undefined,
    {
      refetchOnWindowFocus: "always",
      refetchInterval: isShown ? 30_000 : false,
    },
  );

  if (!data) {
    return error ? (
      <SectionError
        message="Requests waiting for you couldn't be loaded."
        onRetry={() => void refetch()}
      />
    ) : null;
  }

  const inThread = data.flatMap(({ messageId, ...approval }) =>
    messageId ? [{ ...approval, messageId }] : [],
  );
  const shown = isExpanded ? inThread : inThread.slice(0, INITIAL_COUNT);
  const cardIds = [
    ...new Set([
      ...data.filter(({ messageId }) => !messageId).map(({ id }) => id),
      ...decidedHere,
    ]),
  ];
  if (data.length === 0 && cardIds.length === 0) return null;

  return (
    <DoorSection
      title={data.length > 0 ? "Waits for you" : "Decided"}
      count={data.length || undefined}
    >
      <div className="space-y-3">
        {shown.length > 0 && (
          <ul>
            {shown.map((approval) => (
              <li key={approval.id}>
                <WaitingRow
                  approval={approval}
                  now={now}
                  timezone={timezone}
                  onReview={() => show(approval.messageId, approval.id)}
                />
              </li>
            ))}
          </ul>
        )}
        {inThread.length > INITIAL_COUNT && (
          <Button
            variant="ghost"
            size="touch"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded
              ? "Show fewer"
              : `Show ${inThread.length - INITIAL_COUNT} more`}
          </Button>
        )}
        {cardIds.map((id) => (
          <ApprovalCard
            key={id}
            id={id}
            onDecided={() => setDecidedHere((ids) => [...ids, id])}
          />
        ))}
      </div>
    </DoorSection>
  );
}
