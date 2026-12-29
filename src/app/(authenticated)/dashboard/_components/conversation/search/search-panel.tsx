"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { SearchField } from "./search-field";
import { SearchResults } from "./search-results";
import { useMessageSearch } from "./use-message-search";

/**
 * On phones. The field floats where the header was, and the matches cover the
 * thread until one is picked. Then the arrows step through the rest.
 */
export function SearchPanel() {
  const search = useMessageSearch();
  const { inputRef, hits, picked, position, close } = search;
  const [isListOpen, setIsListOpen] = useState(picked === null);
  const isStepping = !isListOpen && picked !== null;

  const goTo = (index: number) => {
    if (!search.goTo(index)) return;
    setIsListOpen(false);
    // The keyboard would cover half of what was just found
    inputRef.current?.blur();
  };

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
      className={cn(
        "absolute inset-0 z-30 transition-opacity duration-150 starting:opacity-0",
        isListOpen ? "bg-background" : "pointer-events-none",
      )}
    >
      {isListOpen && (
        <div className="pt-chat-header absolute inset-0 overflow-y-auto overscroll-contain">
          <div className="mx-auto max-w-[44rem] p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
            <SearchResults search={search} onPick={goTo} />
          </div>
        </div>
      )}
      <form
        className="chat-header-fade h-chat-header pt-safe pointer-events-none absolute inset-x-0 top-0"
        onSubmit={(event) => {
          event.preventDefault();
          goTo(isListOpen ? 0 : (picked ?? -1) + 1);
        }}
      >
        <div className="flex h-15 items-center gap-2 px-2">
          <SearchField
            search={search}
            className="glass ease-spring-ui pointer-events-auto transition-[clip-path] duration-[410ms] [clip-path:inset(-24px_round_48px)] motion-reduce:transition-none starting:[clip-path:inset(0_0_0_calc(100%-2.75rem)_round_22px)]"
            // Beside the X that closes it, a second one would look the same
            hasClear={!isStepping}
            onFocus={() => setIsListOpen(true)}
          >
            {isStepping && (
              <p
                role="status"
                className="text-muted-foreground text-detail shrink-0 pr-4 tabular-nums"
              >
                {position}
              </p>
            )}
          </SearchField>
          {isStepping && (
            <div className="glass pointer-events-auto flex shrink-0 rounded-full">
              <Button
                type="button"
                variant="ghost"
                size="icon-touch"
                className="rounded-full"
                aria-label="Older match"
                disabled={picked >= hits.length - 1}
                onClick={() => goTo(picked + 1)}
              >
                <ChevronUp />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-touch"
                className="rounded-full"
                aria-label="Newer match"
                disabled={picked === 0}
                onClick={() => goTo(picked - 1)}
              >
                <ChevronDown />
              </Button>
            </div>
          )}
          <Button
            type="button"
            variant="ghost"
            size={isStepping ? "icon-touch" : "touch"}
            aria-label={isStepping ? "Close search" : undefined}
            className="glass text-row pointer-events-auto rounded-full"
            onClick={close}
          >
            {isStepping ? <X /> : "Cancel"}
          </Button>
        </div>
      </form>
    </div>
  );
}
