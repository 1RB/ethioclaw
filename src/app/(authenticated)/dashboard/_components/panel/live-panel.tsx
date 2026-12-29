"use client";

import moment from "moment";
import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";
import { useClock } from "../today/use-clock";
import { useRemovedIds } from "../undo/use-removed-ids";
import { PanelCard } from "./panel-card";

const FRAME = "border-border bg-card rounded-panel w-full border p-4";

interface LivePanelProps {
  panelId: string;
}

/** A panel from the database, tickable in place. */
export function LivePanel({ panelId }: LivePanelProps) {
  const now = useClock(moment().valueOf());
  const isRemoved = useRemovedIds(({ ids }) => ids.has(panelId));
  const { data, isLoading, isFetching, refetch } =
    trpc.assistant.listPanels.useQuery(undefined, {
      refetchOnWindowFocus: "always",
    });
  const panel = data?.find(({ id }) => id === panelId);

  // A panel that was just built may be missing from an older list
  if (isLoading || (!panel && isFetching)) {
    return (
      <div role="status" aria-label="Loading panel" className={FRAME}>
        <Skeleton className="h-5 w-32" />
        <Skeleton className="mt-4 h-24" />
      </div>
    );
  }
  if (!data) {
    return (
      <div
        className={`${FRAME} flex flex-wrap items-center justify-between gap-3`}
      >
        <p className="text-muted-foreground text-row">
          This panel couldn&apos;t be loaded.
        </p>
        <Button variant="outline" size="fit" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (!panel || isRemoved) {
    return (
      <p className={`${FRAME} text-muted-foreground text-row`}>
        This panel was deleted.
      </p>
    );
  }
  return <PanelCard panel={panel} now={now} />;
}
