"use client";

import { Check, ChevronRight, Clock, Minus, X } from "lucide-react";
import { Spinner } from "~/components/ui/spinner";
import type { ToolLogEntry } from "../../../tool-results/tool-log-entry";
import { describeStep } from "./describe-step";

const STATUS = {
  executing: { icon: Spinner, label: "Running" },
  complete: { icon: Check, label: "Done" },
  error: { icon: X, label: "Didn't work" },
  held: { icon: Clock, label: "Waiting for your OK" },
  stopped: { icon: Minus, label: "Stopped" },
} as const;

interface ActivityStepProps {
  entry: ToolLogEntry;
  onOpenDetails: (toolCallId: string) => void;
}

export function ActivityStep({ entry, onOpenDetails }: ActivityStepProps) {
  const { title, running, detail } = describeStep(entry);
  const { icon: Icon, label } = STATUS[entry.status];

  return (
    <li>
      <button
        type="button"
        onClick={() => onOpenDetails(entry.id)}
        className="group hover:bg-accent focus-visible:ring-ring flex min-h-11 w-full items-start gap-3 rounded-md px-2 py-2 text-left text-sm transition-colors outline-none focus-visible:ring-2"
      >
        <span className="text-muted-foreground mt-0.5 shrink-0">
          <Icon className="size-4" />
          <span className="sr-only">{label}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block break-words">
            {entry.status === "executing" ? running : title}
          </span>
          {(entry.error ?? detail) && (
            <span className="text-muted-foreground line-clamp-2 break-words">
              {entry.error ?? detail}
            </span>
          )}
        </span>
        <span className="text-muted-foreground group-hover:text-foreground flex shrink-0 items-center gap-1 transition-colors">
          Details
          <ChevronRight className="size-4" />
        </span>
      </button>
    </li>
  );
}
