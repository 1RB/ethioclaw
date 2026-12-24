"use client";

import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";
import { ApprovalCard } from "../../_components/approval/approval-card";

export function PendingApprovals() {
  const { data, isLoading, error, refetch } =
    trpc.assistant.listApprovals.useQuery();

  if (isLoading) return <Skeleton className="rounded-panel h-40 w-full" />;
  if (error && !data) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="alert" className="text-muted-foreground text-row">
          Requests waiting for you couldn&apos;t be loaded.
        </p>
        <Button
          variant="outline"
          className="h-11 pointer-fine:h-9"
          onClick={() => void refetch()}
        >
          Try again
        </Button>
      </div>
    );
  }
  if (!data || data.length === 0) {
    return (
      <p className="text-muted-foreground text-row">
        Nothing is waiting for you.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {data.map((approval) => (
        <li key={approval.id}>
          <ApprovalCard id={approval.id} />
        </li>
      ))}
    </ul>
  );
}
