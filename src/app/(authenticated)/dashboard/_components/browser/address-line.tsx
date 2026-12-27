"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Globe, Lock, RotateCw } from "lucide-react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { getSiteName } from "./get-site-name";
import type { StepQueue } from "./step-queue";

interface AddressLineProps {
  url: string | null;
  hasControl: boolean;
  steps: StepQueue;
}

/** Where the page is. With control it goes back, forward or somewhere else. */
export function AddressLine({ url, hasControl, steps }: AddressLineProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const site = getSiteName(url);
  const Icon = url?.startsWith("https:") ? Lock : Globe;
  const isEditing = hasControl && draft !== null;

  const go = () => {
    const address = draft?.trim();
    if (address && address !== url) steps.add({ type: "go", address });
    inputRef.current?.blur();
  };

  return (
    <div className="flex min-w-0 flex-1 items-center">
      {hasControl && (
        <>
          <Button
            type="button"
            variant="ghost"
            size="icon-touch"
            aria-label="Back"
            className="rounded-full"
            onClick={() => steps.add({ type: "back" })}
          >
            <ChevronLeft />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-touch"
            aria-label="Forward"
            className="rounded-full max-sm:hidden"
            onClick={() => steps.add({ type: "forward" })}
          >
            <ChevronRight />
          </Button>
        </>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          go();
        }}
        className={cn(
          "relative flex h-11 min-w-0 flex-1 items-center rounded-full transition-colors duration-150",
          hasControl && "bg-muted",
        )}
      >
        {hasControl ? (
          <input
            ref={inputRef}
            aria-label="Address"
            data-own-escape=""
            value={isEditing ? draft : (site ?? "")}
            placeholder="Search or enter an address"
            inputMode="url"
            enterKeyHint="go"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onFocus={({ currentTarget }) => {
              setDraft(url ?? "");
              requestAnimationFrame(() => currentTarget.select());
            }}
            onBlur={() => setDraft(null)}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Escape") return;
              event.currentTarget.blur();
            }}
            className={cn(
              "focus-visible:ring-ring placeholder:text-muted-foreground h-full min-w-0 flex-1 rounded-full bg-transparent pr-11 pl-4 text-base outline-none focus-visible:ring-2",
              !isEditing && "text-center max-sm:text-left",
            )}
          />
        ) : (
          <p className="text-row flex min-w-0 flex-1 items-center justify-center gap-1.5 px-2 font-medium">
            <Icon
              aria-hidden
              className="text-muted-foreground size-3.5 shrink-0"
            />
            <span className="truncate">{site ?? "A new page"}</span>
          </p>
        )}
        {hasControl && !isEditing && (
          <Button
            type="button"
            variant="ghost"
            size="icon-touch"
            aria-label="Load the page again"
            className="text-muted-foreground absolute right-0 rounded-full"
            onClick={() => steps.add({ type: "reload" })}
          >
            <RotateCw className="size-4" />
          </Button>
        )}
      </form>
    </div>
  );
}
