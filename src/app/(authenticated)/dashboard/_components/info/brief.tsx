"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { BRIEF_PROMPT } from "~/server/api/routers/assistant/brief-prompt";
import { useAskAssistant } from "../use-ask-assistant";
import { formatDayAndTime, isToday } from "../format-time";
import { HomeSection } from "./home-section";

type HomeData = RouterOutputs["assistant"]["getHome"];

interface BriefProps {
  brief: HomeData["brief"];
  briefScheduled: boolean;
  now: number;
  timezone: string;
}

export function Brief({ brief, briefScheduled, now, timezone }: BriefProps) {
  const askAssistant = useAskAssistant();
  const catchUp = () => askAssistant({ text: BRIEF_PROMPT });
  const current = brief !== null && isToday(brief.createdAt, now, timezone);

  const scheduleLink = !briefScheduled && (
    <Button variant="ghost" className="h-11 md:h-9" asChild>
      <Link href="/dashboard/automations">Schedule it</Link>
    </Button>
  );

  if (!brief) {
    return (
      <HomeSection
        title="Your brief"
        description="What matters today, from the apps you've connected and what your assistant remembers."
      >
        <div className="flex flex-wrap gap-2">
          <Button className="h-11 md:h-9" onClick={catchUp}>
            Catch me up
          </Button>
          {scheduleLink}
        </div>
      </HomeSection>
    );
  }

  const made = formatDayAndTime(brief.createdAt, now, timezone);

  return (
    <HomeSection
      title={current ? "Today's brief" : "Your last brief"}
      description={current ? `Made ${made}` : `Not from today. Made ${made}`}
      action={
        <div className="flex flex-wrap gap-2">
          {scheduleLink}
          <Button
            variant={current ? "ghost" : "default"}
            className="h-11 md:h-9"
            onClick={catchUp}
          >
            {current && <RefreshCw />}
            {current ? "Update" : "Catch me up"}
          </Button>
        </div>
      }
    >
      <p className="text-xl leading-snug font-medium tracking-tight text-pretty break-words md:text-2xl md:leading-snug">
        {brief.headline}
      </p>
      <div className="divide-border border-border mt-6 divide-y border-t">
        {brief.sections.map(({ title, items }, i) => (
          <div
            key={`${i}-${title}`}
            className="grid gap-x-6 gap-y-2 py-4 text-sm sm:grid-cols-[9rem_1fr]"
          >
            <h3 className="text-muted-foreground leading-relaxed font-normal tracking-normal break-words">
              {title}
            </h3>
            <ul className="min-w-0 space-y-2 leading-relaxed">
              {items.map((item, itemIndex) => (
                <li key={itemIndex} className="break-words">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </HomeSection>
  );
}
