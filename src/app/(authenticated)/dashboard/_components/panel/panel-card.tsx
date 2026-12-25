"use client";

import type { RouterInputs, RouterOutputs } from "~/clients/trpc";
import { formatAgo } from "../format-time";
import { PanelBody } from "./panel-body";
import { PanelMenu } from "./panel-menu";
import { useUpdatePanel } from "./use-update-panel";

type Update = Omit<RouterInputs["assistant"]["updatePanel"], "id">;

interface PanelCardProps {
  panel: RouterOutputs["assistant"]["listPanels"][number];
  now: number;
}

export function PanelCard({ panel, now }: PanelCardProps) {
  const updatePanel = useUpdatePanel(panel.id);

  const handleUpdate = async (update: Update) => {
    try {
      await updatePanel.mutateAsync({ id: panel.id, ...update });
    } catch {
      // The hook already rolled back and told the user
    }
  };

  return (
    <article className="border-border bg-card rounded-panel @container w-full min-w-0 border p-4">
      <header className="mb-4 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-card-title tracking-normal text-pretty break-words">
            {panel.emoji && (
              <span aria-hidden className="mr-1.5">
                {panel.emoji}
              </span>
            )}
            {panel.title}
          </h3>
          <p className="text-muted-foreground text-detail mt-0.5">
            Updated {formatAgo(panel.refreshedAt, now)}
          </p>
        </div>
        <PanelMenu
          panel={panel}
          onTogglePin={() => void handleUpdate({ pinned: !panel.pinned })}
        />
      </header>
      <PanelBody
        blocks={panel.blocks}
        onCheck={(block, item, { text, done }) =>
          void handleUpdate({ check: { block, item, text, done } })
        }
      />
    </article>
  );
}
