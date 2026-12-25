"use client";

import Link from "next/link";
import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { PanelCard } from "../panel/panel-card";
import { useRemovedIds } from "../undo/use-removed-ids";
import { InfoSection } from "./info-section";
import { SectionError } from "./section-error";

export function PinnedPanels({ now }: { now: number }) {
  const { data, error, refetch } = trpc.assistant.listPanels.useQuery(
    undefined,
    { refetchOnWindowFocus: "always", refetchInterval: 60_000 },
  );
  const removedIds = useRemovedIds(({ ids }) => ids);

  if (!data) {
    return error ? (
      <SectionError
        message="Your panels couldn't be loaded."
        onRetry={() => void refetch()}
      />
    ) : null;
  }

  const pinned = data.filter(({ id, pinned }) => pinned && !removedIds.has(id));
  if (pinned.length === 0) return null;

  return (
    <InfoSection
      title="Panels"
      action={
        <Button
          asChild
          variant="ghost"
          className="text-muted-foreground -mr-3 h-11 px-3 pointer-fine:h-9"
        >
          <Link href="/dashboard/info/panels">All panels</Link>
        </Button>
      }
    >
      <ul className="space-y-3">
        {pinned.map((panel) => (
          <li key={panel.id}>
            <PanelCard panel={panel} now={now} />
          </li>
        ))}
      </ul>
    </InfoSection>
  );
}
