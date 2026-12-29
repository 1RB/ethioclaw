import { useEffect, useRef } from "react";
import type { RouterOutputs } from "~/clients/trpc";
import { AssistantFace } from "~/components/core/assistant-face";
import { cn } from "~/lib/utils";
import { getFileKind } from "../files/get-file-kind";
import { formatHitDate } from "./format-hit-date";
import { markMatches } from "./mark-matches";

type Hit = RouterOutputs["conversation"]["search"]["hits"][number];

interface SearchHitProps {
  hit: Hit;
  query: string;
  assistantName: string;
  isCurrent: boolean;
  onPick: () => void;
}

export function SearchHit({
  hit,
  query,
  assistantName,
  isCurrent,
  onPick,
}: SearchHitProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const isMine = hit.role === "user";
  const FileIcon =
    hit.fileType !== null &&
    getFileKind({ name: hit.snippet, mediaType: hit.fileType }).icon;

  // The keys can lead to one that is further down
  useEffect(() => {
    if (isCurrent) ref.current?.scrollIntoView({ block: "nearest" });
  }, [isCurrent]);

  const date = (
    <span className="text-muted-foreground text-detail shrink-0">
      {formatHitDate(hit.at)}
    </span>
  );
  const snippet = (
    <span className="text-row line-clamp-2 min-w-0 break-words">
      {FileIcon && (
        <FileIcon aria-hidden className="mr-1.5 inline size-4 align-[-2px]" />
      )}
      {markMatches(hit.snippet, query).map(({ text, start, isMatch }) =>
        isMatch ? (
          <mark
            key={start}
            className="bg-signal/15 text-foreground rounded-[4px] font-medium"
          >
            {text}
          </mark>
        ) : (
          <span key={start}>{text}</span>
        ),
      )}
    </span>
  );

  return (
    <button
      ref={ref}
      type="button"
      aria-current={isCurrent || undefined}
      onClick={onPick}
      className={cn(
        "hover:bg-accent active:bg-accent aria-current:bg-accent focus-visible:ring-ring rounded-panel flex min-h-17 w-full scroll-my-2 gap-3 px-3 py-2.5 text-left transition-colors duration-100 outline-none focus-visible:ring-2 focus-visible:ring-inset",
        isMine ? "items-center" : "items-start",
      )}
    >
      {isMine ? (
        <>
          <span className="bg-muted text-label flex size-9 shrink-0 items-center justify-center rounded-full">
            You
          </span>
          <span className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
            {snippet}
            {date}
          </span>
        </>
      ) : (
        <>
          <AssistantFace size={36} />
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-3">
              <span className="text-row min-w-0 truncate font-medium">
                {assistantName}
              </span>
              {date}
            </span>
            <span className="text-muted-foreground block">{snippet}</span>
          </span>
        </>
      )}
    </button>
  );
}
