"use client";

import { ChevronDown } from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import { cn } from "~/lib/utils";
import { ROW_HOVER } from "../shell/row-surface";
import { useOpenRow } from "../shell/use-open-row";

interface ToDoItemProps {
  suggestion: RouterOutputs["assistant"]["getOverview"]["suggestions"][number];
  onRun: () => void;
  onDismiss: () => void;
}

/** A row that also has its action beside it. What that sends is inside. */
export function ToDoItem({ suggestion, onRun, onDismiss }: ToDoItemProps) {
  const { title, detail, actionLabel, prompt } = suggestion;
  const id = `suggestion-${suggestion.id}`;
  const isOpen = useOpenRow(({ openId }) => openId === id);

  const chevron = (
    <ChevronDown
      aria-hidden
      className="text-muted-foreground ml-1 inline size-3.5 align-[-0.15em] transition-[rotate] duration-160 group-data-[state=open]:rotate-180"
    />
  );

  return (
    <li>
      <Collapsible
        open={isOpen}
        onOpenChange={() => useOpenRow.getState().toggle(id)}
        className={cn(
          "rounded-panel -mx-3 px-3",
          isOpen ? "raised my-1" : ROW_HOVER,
        )}
      >
        {/* A long action goes below the words instead of squeezing them */}
        <div className="flex flex-wrap items-center gap-x-3 py-1">
          <CollapsibleTrigger className="group focus-visible:ring-ring rounded-control min-h-13 min-w-0 flex-[1_1_10rem] py-1.5 text-left outline-none focus-visible:ring-2">
            <span className="text-row block font-medium break-words">
              {title}
              {!detail && chevron}
            </span>
            {detail && (
              <span className="text-muted-foreground text-detail block break-words">
                {detail}
                {chevron}
              </span>
            )}
          </CollapsibleTrigger>
          <Button
            variant="outline"
            size="fit"
            className="my-1 max-w-full"
            onClick={onRun}
          >
            <span className="truncate">{actionLabel}</span>
          </Button>
        </div>
        <CollapsibleContent className="pt-1 pb-2 transition-opacity duration-160 starting:opacity-0">
          <p className="text-muted-foreground text-detail break-words whitespace-pre-wrap">
            Sends: {prompt}
          </p>
          <Button
            variant="ghost"
            size="fit"
            className="text-muted-foreground mt-1 -ml-3 px-3 font-normal"
            aria-label={`Dismiss: ${title}`}
            onClick={onDismiss}
          >
            Dismiss
          </Button>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}
