"use client";

import { ChevronDown } from "lucide-react";
import { AgentMark } from "~/components/core/agent-mark";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import type { ToolLogEntry } from "../../../tool-results/tool-log-entry";
import { ActivityStep } from "./activity-step";
import { describeStep } from "./describe-step";

function summarize(entries: ToolLogEntry[]): string {
  const running = entries.filter((e) => e.status === "executing").pop();
  if (running) return `${describeStep(running).running}…`;

  const [only] = entries;
  if (entries.length === 1 && only) {
    const { title } = describeStep(only);
    if (only.status === "error") return `${title}, didn't work`;
    if (only.status === "held") return `${title}, waiting for your OK`;
    if (only.status === "stopped") return `${title}, stopped`;
    return title;
  }

  const count = (status: ToolLogEntry["status"]) =>
    entries.filter((e) => e.status === status).length;
  const done = count("complete");
  const notes = [
    done > 0 && `Did ${done} ${done === 1 ? "thing" : "things"}`,
    count("held") > 0 && `${count("held")} waiting for your OK`,
    count("error") > 0 && `${count("error")} didn't work`,
    count("stopped") > 0 && `${count("stopped")} stopped`,
  ];
  return notes.filter(Boolean).join(", ");
}

interface ActivityGroupProps {
  entries: ToolLogEntry[];
  onOpenDetails: (toolCallId: string) => void;
}

export function ActivityGroup({ entries, onOpenDetails }: ActivityGroupProps) {
  const isRunning = entries.some((e) => e.status === "executing");

  return (
    <Collapsible>
      <CollapsibleTrigger className="group text-muted-foreground hover:text-foreground focus-visible:ring-ring flex min-h-11 max-w-full items-center gap-2 rounded-sm text-left text-sm transition-colors outline-none focus-visible:ring-2 md:min-h-8">
        {isRunning && <AgentMark size={16} working />}
        <span className="min-w-0 truncate">{summarize(entries)}</span>
        <ChevronDown className="size-4 shrink-0 transition-transform duration-150 group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ol className="border-border mt-1 mb-2 border-l pl-2">
          {entries.map((entry) => (
            <ActivityStep
              key={entry.id}
              entry={entry}
              onOpenDetails={onOpenDetails}
            />
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  );
}
