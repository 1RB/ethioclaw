"use client";

import { memo } from "react";
import type { UIMessage } from "@ai-sdk/react";
import { ErrorBoundary } from "~/components/core/error-boundary";
import { AssistantMessage } from "../assistant-message/assistant-message";
import { UserMessage } from "../user-message";
import type { ThreadActions } from "./thread-context";

interface ThreadRowProps extends ThreadActions {
  message: UIMessage;
  isLive: boolean;
  isLast: boolean;
  /** Comma separated, so an unchanged value keeps the row memoised. */
  hiddenApprovals: string;
}

export const ThreadRow = memo(function ThreadRow({
  message,
  ...props
}: ThreadRowProps) {
  return (
    <div className="mx-auto w-full max-w-[46rem] px-4 pt-6 md:px-6">
      <ErrorBoundary
        fallback={
          <p className="text-muted-foreground text-sm">
            This message couldn&apos;t be shown.
          </p>
        }
      >
        {message.role === "user" ? (
          <UserMessage message={message} />
        ) : (
          <AssistantMessage message={message} {...props} />
        )}
      </ErrorBoundary>
    </div>
  );
});
