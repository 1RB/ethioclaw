"use client";

import { trpc } from "~/clients/trpc";
import { cn } from "~/lib/utils";
import { HomeSection } from "../home/home-section";
import { SectionError } from "../home/section-error";
import { PanelCard } from "./panel-card";
import { PanelExamples } from "./panel-examples";
import { PanelsSkeleton } from "./panels.skeleton";

export function Panels({ now }: { now: number }) {
  const { data, isLoading, refetch } = trpc.assistant.listPanels.useQuery(
    undefined,
    {
      refetchOnMount: "always",
      refetchOnWindowFocus: "always",
      refetchInterval: 60_000,
    },
  );

  if (isLoading) {
    return (
      <HomeSection title="Panels">
        <PanelsSkeleton />
      </HomeSection>
    );
  }

  if (!data) {
    return (
      <HomeSection title="Panels">
        <SectionError
          message="Your panels couldn't be loaded."
          onRetry={() => void refetch()}
        />
      </HomeSection>
    );
  }

  if (data.length === 0) {
    return (
      <HomeSection
        title="Panels"
        description="Trackers, lists and tables your assistant builds and keeps here. Pick one to start, or ask for your own."
      >
        <PanelExamples />
      </HomeSection>
    );
  }

  return (
    <HomeSection title="Panels">
      <ul
        className={cn(
          "grid items-start gap-4",
          data.length > 1 && "sm:grid-cols-2",
        )}
      >
        {data.map((panel) => (
          <li key={panel.id} className="min-w-0">
            <PanelCard panel={panel} now={now} />
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
