import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { Button } from "~/components/ui/button";
import { getAssistantName } from "~/lib/greeting";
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
  const { data } = trpc.trustclaw.getInstance.useQuery();
  const typedCount = Array.from(typed.trim()).length;

  if (!canSearch) {
    // Long enough, and about to be looked for
    if (typedCount > 1) return <SearchResultsSkeleton />;
    return (
      <p
        role="status"
        className="text-muted-foreground text-row px-6 py-16 text-center"
      >
        {typedCount === 1
          ? "Type one more letter"
          : "Find anything you talked about"}
      </p>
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
              assistantName={getAssistantName(data?.onboardingState?.name)}
              isCurrent={index === picked}
              onPick={() => onPick(index)}
            />
          </li>
        ))}
      </ul>
      {search.hasNextPage && (
        <Button
          variant="ghost"
          size="fit"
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
