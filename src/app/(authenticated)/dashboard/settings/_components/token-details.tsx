"use client";

import { ChevronRight } from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import { UsageDailyTable } from "./usage-daily-table";
import { UsageStats } from "./usage-stats";

interface TokenDetailsProps {
  usage: RouterOutputs["trustclaw"]["getUsage"];
}

/** What the models count in, for the few who want to know. */
export function TokenDetails({ usage: { totals, daily } }: TokenDetailsProps) {
  const cache = [
    { label: "Cache read", value: totals.cacheReadTokens },
    { label: "Cache write", value: totals.cacheWriteTokens },
  ];
  const hasCache = cache.some(({ value }) => value > 0);

  return (
    <Collapsible className="mt-4">
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="fit" className="group -mx-3 px-3">
          Token details
          <ChevronRight className="text-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-90" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-5 pt-3">
        <UsageStats
          stats={[
            { label: "Input tokens", value: totals.inputTokens },
            { label: "Output tokens", value: totals.outputTokens },
            ...(hasCache ? cache : []),
          ]}
        />
        <UsageDailyTable daily={daily} />
      </CollapsibleContent>
    </Collapsible>
  );
}
