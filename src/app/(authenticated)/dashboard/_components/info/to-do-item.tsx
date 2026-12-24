"use client";

import { ChevronRight, X } from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";

interface ToDoItemProps {
  suggestion: RouterOutputs["assistant"]["getOverview"]["suggestions"][number];
  onRun: () => void;
  onDismiss: () => void;
}

export function ToDoItem({ suggestion, onRun, onDismiss }: ToDoItemProps) {
  const { title, detail, actionLabel, prompt } = suggestion;

  return (
    <li className="px-4 pt-3 pb-2">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-row font-medium break-words">{title}</p>
          {detail && (
            <p className="text-muted-foreground text-detail mt-0.5 break-words">
              {detail}
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon-touch"
          className="text-muted-foreground -mt-2.5 -mr-3"
          aria-label={`Dismiss: ${title}`}
          onClick={onDismiss}
        >
          <X className="size-4.5!" />
        </Button>
      </div>
      <Collapsible>
        <div className="mt-2 flex flex-wrap items-center gap-x-3">
          <Button
            variant="outline"
            className="rounded-control text-row h-11 max-w-full shadow-none pointer-fine:h-9"
            onClick={onRun}
          >
            <span className="truncate">{actionLabel}</span>
          </Button>
          <CollapsibleTrigger
            aria-label={`What "${actionLabel}" sends for: ${title}`}
            className="group text-muted-foreground hover:text-foreground focus-visible:ring-ring text-detail flex min-h-11 items-center gap-1 rounded-md px-1 transition-colors outline-none focus-visible:ring-2"
          >
            What this sends
            <ChevronRight
              aria-hidden
              className="size-3.5 transition-transform group-data-[state=open]:rotate-90"
            />
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent>
          <p className="bg-background text-detail rounded-control mt-1 mb-2 px-3 py-2.5 break-words whitespace-pre-wrap">
            {prompt}
          </p>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}
