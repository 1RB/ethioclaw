"use client";

import { useState } from "react";
import type { RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { ApprovalCard } from "../approval/approval-card";
import { HomeSection } from "../info/home-section";

type PendingApproval = RouterOutputs["assistant"]["listApprovals"][number];
type ListedApproval = Pick<PendingApproval, "id" | "createdAt">;

const INITIAL_COUNT = 3;

export function Approvals({ pending }: { pending: PendingApproval[] }) {
  const [showAll, setShowAll] = useState(false);
  // Decided requests leave the server's list, but their outcome (a failed send,
  // for example) has to stay readable.
  const [decided, setDecided] = useState<ListedApproval[]>([]);

  const decidedIds = new Set(decided.map(({ id }) => id));
  const waiting = pending.filter(({ id }) => !decidedIds.has(id));
  const shown: ListedApproval[] = [
    ...decided,
    ...(showAll ? waiting : waiting.slice(0, INITIAL_COUNT)),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  if (shown.length === 0) return null;

  const handleDecided = ({ id, createdAt }: ListedApproval) =>
    setDecided((prev) =>
      prev.some((item) => item.id === id) ? prev : [...prev, { id, createdAt }],
    );

  return (
    <HomeSection
      title={waiting.length > 0 ? "Needs your OK" : "Decided"}
      count={waiting.length > 0 ? waiting.length : undefined}
    >
      <ul className="space-y-3">
        {shown.map((approval) => (
          <li key={approval.id}>
            <ApprovalCard
              id={approval.id}
              onDecided={() => handleDecided(approval)}
            />
          </li>
        ))}
      </ul>
      {waiting.length > INITIAL_COUNT && (
        <Button
          variant="ghost"
          className="mt-3 h-11 md:h-9"
          aria-expanded={showAll}
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? "Show fewer" : `Show all ${waiting.length}`}
        </Button>
      )}
    </HomeSection>
  );
}
