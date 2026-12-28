import { useEffect, useRef } from "react";
import { UserRound } from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";
import { AssistantFace } from "~/components/core/assistant-face";
import { getFileKind } from "../files/get-file-kind";
import { formatHitDate } from "./format-hit-date";
import { markMatches } from "./mark-matches";

type Hit = RouterOutputs["conversation"]["search"]["hits"][number];

interface SearchHitProps {
  hit: Hit;
  query: string;
  isCurrent: boolean;
  onPick: () => void;
}

export function SearchHit({ hit, query, isCurrent, onPick }: SearchHitProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const isMine = hit.role === "user";
  const FileIcon =
    hit.fileType !== null &&
    getFileKind({ name: hit.snippet, mediaType: hit.fileType }).icon;

  // The keys can lead to one that is further down
  useEffect(() => {
    if (isCurrent) ref.current?.scrollIntoView({ block: "nearest" });
  }, [isCurrent]);

  return (
    <button
      ref={ref}
      type="button"
      aria-current={isCurrent || undefined}
      onClick={onPick}
      className="hover:bg-accent active:bg-accent aria-current:bg-accent focus-visible:ring-ring flex min-h-17 w-full scroll-my-2 items-start gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors duration-100 outline-none focus-visible:ring-2 focus-visible:ring-inset"
    >
      {isMine ? (
        <span
          aria-hidden
          className="border-border bg-background text-foreground flex size-9 shrink-0 items-center justify-center rounded-full border"
        >
          <UserRound className="size-4.5" />
        </span>
      ) : (
        <AssistantFace size={36} />
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-row font-medium">
            {isMine ? "You" : "Assistant"}
          </span>
          <span className="text-muted-foreground text-detail shrink-0">
            {formatHitDate(hit.at)}
          </span>
        </span>
        <span className="text-muted-foreground text-row line-clamp-2 break-words">
          {FileIcon && (
            <FileIcon
              aria-hidden
              className="mr-1.5 inline size-4 align-[-2px]"
            />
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
      </span>
    </button>
  );
}
