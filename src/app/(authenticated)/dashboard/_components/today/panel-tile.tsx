"use client";

import type { RouterOutputs } from "~/clients/trpc";
import { formatAgo } from "../format-time";
import { useOpenRow } from "../shell/use-open-row";
import { getPanelFact } from "./get-panel-fact";

interface PanelTileProps {
  panel: RouterOutputs["assistant"]["listPanels"][number];
  id: string;
  now: number;
}

/** A panel at a glance. A tap opens all of it in this place. */
export function PanelTile({ panel, id, now }: PanelTileProps) {
  const { title, emoji, blocks, refreshedAt } = panel;

  return (
    <button
      type="button"
      aria-expanded={false}
      onClick={() => useOpenRow.getState().toggle(id)}
      className="press raised rounded-panel focus-visible:ring-ring flex h-full min-h-22 w-full flex-col justify-between gap-2 p-3.5 text-left outline-none focus-visible:ring-2"
    >
      <span className="text-row line-clamp-2 font-medium break-words">
        {emoji && (
          <span aria-hidden className="mr-1.5">
            {emoji}
          </span>
        )}
        {title}
      </span>
      <span className="text-muted-foreground text-detail block w-full truncate tabular-nums">
        {getPanelFact(blocks) ?? `Updated ${formatAgo(refreshedAt, now)}`}
      </span>
    </button>
  );
}
