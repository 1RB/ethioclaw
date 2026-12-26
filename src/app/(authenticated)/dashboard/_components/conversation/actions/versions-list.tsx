"use client";

import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { formatExactTime } from "./format-exact-time";
import { VersionsListSkeleton } from "./versions-list.skeleton";

interface VersionsListProps {
  messageId: string;
}

/** Every wording of an edited message, and the replies that an edit replaced. */
export function VersionsList({ messageId }: VersionsListProps) {
  const { data, isLoading, refetch } = trpc.conversation.versions.useQuery(
    { id: messageId },
    { refetchOnMount: "always" },
  );

  if (isLoading) return <VersionsListSkeleton />;
  if (!data) {
    return (
      <ErrorDisplay
        message="The edits couldn't be loaded."
        retryText="Try again"
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <ol className="divide-border divide-y">
      {data.map(({ text, at, replacedReply }) => (
        <li key={at.getTime()} className="py-3 first:pt-0">
          <p className="text-muted-foreground text-label">
            {formatExactTime(at)}
          </p>
          <p className="text-bubble mt-1 break-words whitespace-pre-wrap">
            {text}
          </p>
          {replacedReply && (
            <div className="bg-muted rounded-control mt-2 px-3 py-2">
              <p className="text-muted-foreground text-label">
                The reply this replaced
              </p>
              <p className="text-muted-foreground text-row mt-1 break-words whitespace-pre-wrap">
                {replacedReply}
              </p>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
