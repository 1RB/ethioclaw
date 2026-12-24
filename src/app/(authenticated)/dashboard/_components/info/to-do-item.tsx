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
  suggestion: RouterOutputs["assistant"]["getHome"]["suggestions"][number];
  /** True while its prompt waits in chat for its turn. */
  isQueued: boolean;
  onRun: () => void;
  onDismiss: () => void;
}

export function ToDoItem({
  suggestion,
  isQueued,
  onRun,
  onDismiss,
}: ToDoItemProps) {
  const { title, detail, actionLabel, prompt } = suggestion;

  return (
    <li className="py-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-medium break-words">{title}</p>
          {detail && (
            <p className="text-muted-foreground mt-1 break-words">{detail}</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="outline"
            className="h-11 max-w-full shadow-none md:h-9"
            disabled={isQueued}
            onClick={onRun}
          >
            <span className="truncate">
              {isQueued ? "Waiting in chat" : actionLabel}
            </span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground size-11 md:size-9"
            aria-label={`Dismiss: ${title}`}
            onClick={onDismiss}
          >
            <X />
          </Button>
        </div>
      </div>
      <Collapsible>
        <CollapsibleTrigger
          aria-label={`What "${actionLabel}" sends for: ${title}`}
          className="group text-muted-foreground hover:text-foreground focus-visible:ring-ring flex min-h-11 items-center gap-1 rounded-md text-xs transition-colors outline-none focus-visible:ring-2 md:min-h-8"
        >
          <ChevronRight className="size-3.5 transition-transform group-data-[state=open]:rotate-90" />
          What this sends
        </CollapsibleTrigger>
        <CollapsibleContent>
          <p className="bg-muted rounded-lg px-3 py-2.5 text-sm break-words whitespace-pre-wrap">
            {prompt}
          </p>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}
