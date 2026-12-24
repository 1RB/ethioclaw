"use client";

import { Check, Clock, X } from "lucide-react";
import { trpc } from "~/clients/trpc";
import type { RouterOutputs } from "~/clients/trpc";
import { trpcToastOnError } from "~/components/core/toast-notifications";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";
import { Spinner } from "~/components/ui/spinner";
import { ApprovalDetails } from "./approval-details";

type Decision = RouterOutputs["assistant"]["decideApproval"];

const OUTCOMES = {
  approved: { label: "Approved and done", icon: Check },
  denied: { label: "Skipped", icon: X },
  failed: { label: "Approved, but it didn't go through", icon: X },
  expired: { label: "Expired before you decided", icon: Clock },
  executing: { label: "Running now", icon: Clock },
  withdrawn: { label: "Withdrawn, you changed your message", icon: X },
  replaced: { label: "Replaced", icon: X },
} as const;

interface ApprovalCardProps {
  id: string;
  onDecided?: (decision: Decision) => void;
}

export function ApprovalCard({ id, onDecided }: ApprovalCardProps) {
  const utils = trpc.useUtils();
  const { data, isLoading, error } = trpc.assistant.getApproval.useQuery(
    { id },
    {
      refetchInterval: (query) =>
        query.state.data?.status === "executing" ? 3_000 : false,
    },
  );
  const decide = trpc.assistant.decideApproval.useMutation({
    onError: trpcToastOnError,
    onSuccess: onDecided,
    onSettled: () => {
      void utils.assistant.getApproval.invalidate({ id });
      void utils.assistant.listApprovals.invalidate();
      void utils.assistant.getActivity.invalidate();
      void utils.trustclaw.getHistory.invalidate();
    },
  });

  const handleDecide = async (decision: "approve" | "deny") => {
    try {
      await decide.mutateAsync({ id, decision });
    } catch {
      // trpcToastOnError already told the user
    }
  };

  if (isLoading) return <Skeleton className="h-40 w-full rounded-xl" />;
  if (error || !data) {
    return (
      <p className="text-muted-foreground text-sm">
        This request couldn&apos;t be loaded.
      </p>
    );
  }

  if (data.status !== "pending") {
    const { label, icon: Icon } = OUTCOMES[data.status];
    return (
      <div className="border-border text-muted-foreground flex items-start gap-3 rounded-xl border px-4 py-3 text-sm">
        <Icon className="mt-0.5 size-4 shrink-0" />
        <div className="min-w-0">
          <p className="text-foreground">{label}</p>
          <p className="break-words">{data.error ?? data.title}</p>
        </div>
      </div>
    );
  }

  const approving = decide.isPending && decide.variables.decision === "approve";

  return (
    <article className="border-border bg-card overflow-hidden rounded-xl border">
      <div className="p-4 md:p-5">
        <p className="text-signal text-sm font-medium">Needs your OK</p>
        <h3 className="mt-1 text-base leading-snug break-words">{data.title}</h3>
        <div className="mt-4">
          <ApprovalDetails toolName={data.toolName} input={data.input} />
        </div>
      </div>
      <div className="border-border flex gap-2 border-t p-3">
        <Button
          className="h-11 flex-1 sm:flex-none sm:px-6"
          disabled={decide.isPending}
          onClick={() => void handleDecide("approve")}
        >
          {approving ? <Spinner /> : <Check />}
          Approve
        </Button>
        <Button
          variant="ghost"
          className="h-11 flex-1 sm:flex-none sm:px-6"
          disabled={decide.isPending}
          onClick={() => void handleDecide("deny")}
        >
          Skip
        </Button>
      </div>
    </article>
  );
}
