"use client";

import { useLayoutEffect } from "react";
import { trpc } from "~/clients/trpc";
import { cn } from "~/lib/utils";
import { SectionError } from "../info/section-error";
import { useRemovedIds } from "../undo/use-removed-ids";
import { PanelCard } from "./panel-card";
import { PanelExamples } from "./panel-examples";
import { PanelsSkeleton } from "./panels.skeleton";

export function Panels({ now }: { now: number }) {
  const removedIds = useRemovedIds(({ ids }) => ids);
  const { data, isLoading, refetch } = trpc.assistant.listPanels.useQuery(
    undefined,
    {
      refetchOnMount: "always",
      refetchOnWindowFocus: "always",
      refetchInterval: 60_000,
    },
  );

  // The router looks for the panel in the address before the list is there
  const isListed = !isLoading && data !== undefined;
  useLayoutEffect(() => {
    if (!isListed || !location.hash) return;
    document
      .getElementById(location.hash.slice(1))
      ?.scrollIntoView({ block: "start" });
  }, [isListed]);

  if (isLoading) return <PanelsSkeleton />;
  if (!data) {
    return (
      <SectionError
        message="Your panels couldn't be loaded."
        onRetry={() => void refetch()}
      />
    );
  }

  const panels = data.filter(({ id }) => !removedIds.has(id));
  if (panels.length === 0) {
    return (
      <>
        <p className="text-row mb-3">
          Pick one to start, or ask for your own in the conversation.
        </p>
        <PanelExamples />
      </>
    );
  }

  return (
    <ul
      className={cn(
        "grid items-start gap-3",
        panels.length > 1 && "@xl:grid-cols-2",
      )}
    >
      {panels.map((panel) => (
        <li
          key={panel.id}
          id={`panel-${panel.id}`}
          className="min-w-0 scroll-mt-4"
        >
          <PanelCard panel={panel} now={now} />
        </li>
      ))}
    </ul>
  );
}
