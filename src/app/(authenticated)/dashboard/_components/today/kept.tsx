"use client";

import { useState } from "react";
import { trpc } from "~/clients/trpc";
import { DoorSection } from "../shell/door-section";
import { useRemovedIds } from "../undo/use-removed-ids";
import { KeptPanel } from "./kept-panel";
import { TODAY_PATH } from "../shell/screens";
import { useIsShown } from "../use-is-shown";
import { SectionError } from "./section-error";
import { ShowMoreButton } from "./show-more-button";
import { useOpenRow } from "../shell/use-open-row";

const INITIAL_COUNT = 4;

/** Lists, trackers and tables from the conversation. Those on top come first. */
export function Kept({ now }: { now: number }) {
  const isShown = useIsShown(TODAY_PATH);
  const [showAll, setShowAll] = useState(false);
  const openId = useOpenRow((state) => state.openId);
  const { data, error, refetch } = trpc.assistant.listPanels.useQuery(
    undefined,
    {
      refetchOnWindowFocus: "always",
      refetchInterval: isShown ? 60_000 : false,
    },
  );
  const removedIds = useRemovedIds(({ ids }) => ids);

  if (!data) {
    return error ? (
      <SectionError
        message="Your lists and trackers couldn't be loaded."
        onRetry={() => void refetch()}
      />
    ) : null;
  }

  const panels = data.filter(({ id }) => !removedIds.has(id));
  if (panels.length === 0) return null;
  const sorted = [
    ...panels.filter(({ pinned }) => pinned),
    ...panels.filter(({ pinned }) => !pinned),
  ];
  const isFurtherDown = sorted
    .slice(INITIAL_COUNT)
    .some(({ id }) => openId === `panel-${id}`);
  const isAll = showAll || isFurtherDown;

  return (
    <DoorSection title="Lists and trackers">
      <ul className="mt-2 grid grid-cols-1 gap-3 @xs:grid-cols-2">
        {(isAll ? sorted : sorted.slice(0, INITIAL_COUNT)).map((panel) => (
          <KeptPanel key={panel.id} panel={panel} now={now} />
        ))}
      </ul>
      {sorted.length > INITIAL_COUNT && !isFurtherDown && (
        <ShowMoreButton
          hiddenCount={sorted.length - INITIAL_COUNT}
          isExpanded={showAll}
          onToggle={() => setShowAll(!showAll)}
        />
      )}
    </DoorSection>
  );
}
