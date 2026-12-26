import { Search } from "lucide-react";
import { ErrorDisplay } from "~/components/core/error-display";
import { Button } from "~/components/ui/button";
import { SearchHit } from "./search-hit";
import { SearchResultsSkeleton } from "./search-results.skeleton";
import type { MessageSearch } from "./use-message-search";

interface SearchResultsProps {
  search: MessageSearch;
  onPick: (index: number) => void;
}

export function SearchResults({
  search: { typed, query, canSearch, search, hits, picked },
  onPick,
}: SearchResultsProps) {
  if (!canSearch) {
    return (
      <div
        className={
          typed.trim()
            ? "hidden"
            : "text-muted-foreground text-row flex flex-col items-center gap-3 px-6 py-16 text-center"
        }
      >
        <Search aria-hidden className="size-6" />
        Find anything you talked about
      </div>
    );
  }
  if (hits.length === 0) {
    if (search.isError) {
      return (
        <ErrorDisplay
          message="The search didn't work."
          retryText="Try again"
          onRetry={() => void search.refetch()}
        />
      );
    }
    if (!search.isSuccess) return <SearchResultsSkeleton />;
    return (
      <p
        role="status"
        className="text-muted-foreground text-row px-6 py-16 text-center break-words"
      >
        No messages with “{query}”
      </p>
    );
  }
  return (
    <>
      <ul aria-label="Matches" className="space-y-0.5">
        {hits.map((hit, index) => (
          <li key={hit.messageId}>
            <SearchHit
              hit={hit}
              query={query}
              isCurrent={index === picked}
              onPick={() => onPick(index)}
            />
          </li>
        ))}
      </ul>
      {search.hasNextPage && (
        <Button
          variant="ghost"
          size="touch"
          className="mt-1 w-full"
          disabled={search.isFetchingNextPage}
          onClick={() => void search.fetchNextPage()}
        >
          {search.isFetchingNextPage ? "Loading…" : "Show older matches"}
        </Button>
      )}
    </>
  );
}
