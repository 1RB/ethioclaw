"use client";

import { ChevronRight } from "lucide-react";
import { ErrorBoundary } from "~/components/core/error-boundary";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import { DangerZone } from "./danger-zone";
import { ModelSettings } from "./model-settings";
import { UsageSettings } from "./usage-settings";

export function AdvancedSettings({ currentModel }: { currentModel: string }) {
  return (
    <Collapsible className="py-3">
      <CollapsibleTrigger className="group focus-visible:ring-ring flex min-h-13 w-full items-center justify-between gap-3 rounded-md text-left outline-none focus-visible:ring-2">
        <span>
          <span className="text-section block">Advanced</span>
          <span className="text-muted-foreground text-detail block">
            Model, usage and deleting your assistant
          </span>
        </span>
        <ChevronRight
          aria-hidden
          className="text-muted-foreground size-4 shrink-0 transition-transform group-data-[state=open]:rotate-90"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="divide-border divide-y pt-4">
        <ErrorBoundary>
          <ModelSettings currentModel={currentModel} />
        </ErrorBoundary>
        <ErrorBoundary>
          <UsageSettings />
        </ErrorBoundary>
        <ErrorBoundary>
          <DangerZone />
        </ErrorBoundary>
      </CollapsibleContent>
    </Collapsible>
  );
}
