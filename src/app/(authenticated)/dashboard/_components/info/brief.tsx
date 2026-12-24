"use client";

import Link from "next/link";
import type { RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { BriefCard } from "../brief/brief-card";
import { formatDayAndTime, isToday } from "../format-time";
import { useAskAssistant } from "../use-ask-assistant";
import { InfoSection } from "./info-section";

type Overview = RouterOutputs["assistant"]["getOverview"];

interface BriefProps {
  brief: Overview["brief"];
  briefScheduled: boolean;
  now: number;
  timezone: string;
}

export function Brief({ brief, briefScheduled, now, timezone }: BriefProps) {
  const askAssistant = useAskAssistant();
  const isCurrent = brief !== null && isToday(brief.createdAt, now, timezone);

  return (
    <InfoSection
      title="Brief"
      description={
        brief
          ? `Made ${formatDayAndTime(brief.createdAt, now, timezone)}`
          : "What matters today, from your apps and what it remembers"
      }
    >
      {brief && (
        <BriefCard headline={brief.headline} sections={brief.sections} />
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant={isCurrent ? "outline" : "default"}
          className="rounded-control text-row h-11 shadow-none pointer-fine:h-9"
          onClick={() =>
            askAssistant({ text: "Catch me up", action: { type: "brief" } })
          }
        >
          Catch me up
        </Button>
        {!briefScheduled && (
          <Button
            asChild
            variant="ghost"
            className="rounded-control text-row h-auto min-h-11 max-w-full whitespace-normal pointer-fine:min-h-9"
          >
            <Link href="/dashboard/automations">Get it every morning</Link>
          </Button>
        )}
      </div>
    </InfoSection>
  );
}
