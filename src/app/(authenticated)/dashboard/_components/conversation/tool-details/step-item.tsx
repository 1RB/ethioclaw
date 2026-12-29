"use client";

import { Check, ChevronDown, Clock, Minus, X } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import { Spinner } from "~/components/ui/spinner";
import type { ToolLogEntry } from "../../tool-results/tool-log-entry";
import { describeStep } from "./describe-step";
import { StepDetails } from "./step-details";

const STATUS = {
  executing: { icon: Spinner, label: "Running" },
  complete: { icon: Check, label: "Done" },
  error: { icon: X, label: "Didn't work" },
  held: { icon: Clock, label: "Asked for your OK" },
  stopped: { icon: Minus, label: "Not done" },
} as const;

interface StepItemProps {
  entry: ToolLogEntry;
  /** Then it is what they came for, so it is open already. */
  isOnly: boolean;
}

/** One step, which opens in place to what was sent and what came back. */
export function StepItem({ entry, isOnly }: StepItemProps) {
  const { title, running, detail } = describeStep(entry);
  const { icon: Icon, label } = STATUS[entry.status];
  const note = entry.error ?? detail;

  return (
    <li>
      <Collapsible defaultOpen={isOnly}>
        <CollapsibleTrigger className="group focus-visible:ring-ring rounded-control flex min-h-11 w-full items-start gap-3 py-2.5 text-left outline-none focus-visible:ring-2">
          <span className="text-muted-foreground mt-1 shrink-0">
            <Icon className="size-4" />
            <span className="sr-only">{label}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="text-row block break-words">
              {entry.status === "executing" ? running : title}
            </span>
            {note && (
              <span className="text-muted-foreground text-detail line-clamp-2 break-words">
                {note}
              </span>
            )}
          </span>
          <ChevronDown className="text-muted-foreground mt-1 size-4 shrink-0 transition-transform duration-150 group-data-[state=open]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent className="pb-4 pl-7">
          <StepDetails entry={entry} />
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}
