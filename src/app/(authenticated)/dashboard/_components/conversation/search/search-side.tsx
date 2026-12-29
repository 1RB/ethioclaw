"use client";

import { X } from "lucide-react";
import { Button } from "~/components/ui/button";
import { SearchField } from "./search-field";
import { SearchResults } from "./search-results";
import { useMessageSearch } from "./use-message-search";

/** On wide screens, over the open door. The thread beside it shows a match. */
export function SearchSide() {
  const search = useMessageSearch();
  const { picked, position, goTo, close } = search;

  return (
    <div
      role="search"
      aria-label="Search this conversation"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
      className="animate-pane-in flex h-full flex-col px-2"
    >
      <form
        className="mt-1.5 flex h-15 shrink-0 items-center gap-1 pr-1.5 pl-3"
        onSubmit={(event) => {
          event.preventDefault();
          goTo((picked ?? -1) + 1);
        }}
      >
        <SearchField
          search={search}
          className="raised focus-within:ring-muted-foreground/60 ring-1 ring-transparent transition-shadow ring-inset"
          onKeyDown={(event) => {
            const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
            if (!step) return;
            event.preventDefault();
            goTo(picked === null ? 0 : picked + step);
          }}
        >
          <p
            role="status"
            className="text-muted-foreground text-detail shrink-0 tabular-nums"
          >
            {position}
          </p>
        </SearchField>
        <Button
          type="button"
          variant="ghost"
          size="icon-touch"
          aria-label="Close search"
          className="text-muted-foreground rounded-full"
          onClick={close}
        >
          <X />
        </Button>
      </form>
      <div className="pane-fade min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-3">
        <SearchResults search={search} onPick={goTo} />
      </div>
    </div>
  );
}
