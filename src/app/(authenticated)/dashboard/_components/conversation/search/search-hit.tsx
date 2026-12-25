import type { RouterOutputs } from "~/clients/trpc";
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
  return (
    <button
      type="button"
      aria-current={isCurrent || undefined}
      onClick={onPick}
      className="hover:bg-accent active:bg-accent aria-current:bg-accent focus-visible:ring-ring rounded-control flex min-h-15 w-full flex-col justify-center px-3 py-2 text-left transition-colors duration-100 outline-none focus-visible:ring-2 focus-visible:ring-inset"
    >
      <span className="text-muted-foreground text-detail flex w-full justify-between gap-3">
        <span>{hit.role === "user" ? "You" : "Assistant"}</span>
        <span>{formatHitDate(hit.at)}</span>
      </span>
      <span className="text-row w-full truncate">
        {markMatches(hit.snippet, query).map(({ text, start, isMatch }) =>
          isMatch ? (
            <mark
              key={start}
              className="text-foreground bg-transparent font-semibold"
            >
              {text}
            </mark>
          ) : (
            <span key={start} className="text-muted-foreground">
              {text}
            </span>
          ),
        )}
      </span>
    </button>
  );
}
