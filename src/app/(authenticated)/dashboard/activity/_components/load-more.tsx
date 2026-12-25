"use client";

import { useEffect, useRef } from "react";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";

interface LoadMoreProps {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  onLoadMore: () => void;
  /** Loads as it scrolls into view. Otherwise waits for a tap. */
  auto?: boolean;
}

export function LoadMore({
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
  onLoadMore,
  auto = true,
}: LoadMoreProps) {
  const ref = useRef<HTMLDivElement>(null);
  const onLoadMoreRef = useRef(onLoadMore);
  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
  });

  // A failed page waits for a tap, so an outage can't become a request loop.
  const shouldWatch =
    auto && hasNextPage && !isFetchingNextPage && !isFetchNextPageError;

  useEffect(() => {
    const element = ref.current;
    if (!element || !shouldWatch) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onLoadMoreRef.current();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [shouldWatch]);

  if (!hasNextPage) return null;

  return (
    <div
      ref={ref}
      className="flex min-h-11 flex-col items-center justify-center gap-2 py-6"
    >
      {isFetchNextPageError && (
        <p role="alert" className="text-muted-foreground text-row">
          The next part didn&apos;t load.
        </p>
      )}
      {isFetchingNextPage ? (
        <Spinner className="text-muted-foreground" />
      ) : (
        <Button
          variant="outline"
          className="h-11 pointer-fine:h-9"
          onClick={onLoadMore}
        >
          {isFetchNextPageError ? "Try again" : "Load more"}
        </Button>
      )}
    </div>
  );
}
