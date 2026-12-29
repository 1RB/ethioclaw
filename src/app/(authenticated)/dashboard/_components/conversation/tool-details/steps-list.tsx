"use client";

import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { toToolEntry } from "../message/to-tool-entry";
import { useConversation } from "../store/use-conversation";
import { StepItem } from "./step-item";
import { StepsListSkeleton } from "./steps-list.skeleton";

interface StepsListProps {
  replyId: string;
}

/** What a reply did, step by step. The content of the "steps" sheet. */
export function StepsList({ replyId }: StepsListProps) {
  const isRunning = useConversation(({ run }) => run?.replyId === replyId);
  const { data, error, refetch } = trpc.conversation.steps.useQuery(
    { replyId },
    { refetchInterval: isRunning ? 2_000 : false },
  );

  if (error && !data) {
    return (
      <ErrorDisplay
        message="The steps couldn't be loaded."
        retryText="Try again"
        onRetry={() => void refetch()}
      />
    );
  }
  if (!data) return <StepsListSkeleton />;
  if (data.steps.length === 0) {
    return (
      <p className="text-muted-foreground text-row py-2">
        No steps. This was answered without looking anything up.
      </p>
    );
  }
  return (
    <ol className="divide-border divide-y">
      {data.steps.map((step) => (
        <StepItem
          key={step.toolCallId}
          entry={toToolEntry(step, isRunning)}
          isOnly={data.steps.length === 1}
        />
      ))}
    </ol>
  );
}
