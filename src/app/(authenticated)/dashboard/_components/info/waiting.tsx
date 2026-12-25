"use client";

import { useState } from "react";
import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { ApprovalCard } from "../approval/approval-card";
import { GroupedList } from "../shell/grouped-list";
import { InfoSection } from "./info-section";
import { SectionError } from "./section-error";
import { useReviewCard } from "./use-review-card";
import { WaitingRow } from "./waiting-row";

const INITIAL_COUNT = 3;

/** The card itself stays in the conversation, so that a request exists once. */
export function Waiting() {
  const [isExpanded, setIsExpanded] = useState(false);
  // Requests from before replies were recorded have no place in the thread
  const [decidedHere, setDecidedHere] = useState<string[]>([]);
  const review = useReviewCard();
  const { data, error, refetch } = trpc.assistant.listApprovals.useQuery(
    undefined,
    { refetchOnWindowFocus: "always", refetchInterval: 30_000 },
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
    <InfoSection
      title={data.length > 0 ? "Waiting for you" : "Decided"}
      count={data.length || undefined}
    >
      <div className="space-y-3">
        {shown.length > 0 && (
          <GroupedList>
            {shown.map((approval) => (
              <li key={approval.id}>
                <WaitingRow
                  approval={approval}
                  onReview={() => review(approval.id, approval.messageId)}
                />
              </li>
            ))}
          </GroupedList>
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
    </InfoSection>
  );
}
