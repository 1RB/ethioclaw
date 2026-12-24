"use client";

import type { PanelBlock } from "~/server/api/routers/trustclaw/agent/tools/panel-save.schema";
import { BarsBlock } from "./bars-block";
import { ChecklistBlock, type ChecklistItem } from "./checklist-block";
import { ListBlock } from "./list-block";
import { ProgressBlock } from "./progress-block";
import { StatsBlock } from "./stats-block";
import { TableBlock } from "./table-block";
import { TextBlock } from "./text-block";

interface PanelBodyProps {
  blocks: PanelBlock[];
  onCheck?: (
    blockIndex: number,
    itemIndex: number,
    item: ChecklistItem,
  ) => void;
  disabled?: boolean;
}

export function PanelBody({ blocks, onCheck, disabled }: PanelBodyProps) {
  const renderBlock = (block: PanelBlock, index: number) => {
    switch (block.type) {
      case "stats":
        return <StatsBlock items={block.items} />;
      case "list":
        return <ListBlock items={block.items} />;
      case "checklist":
        return (
          <ChecklistBlock
            items={block.items}
            disabled={disabled}
            onCheck={
              onCheck && ((itemIndex, item) => onCheck(index, itemIndex, item))
            }
          />
        );
      case "bars":
        return <BarsBlock items={block.items} unit={block.unit} />;
      case "progress":
        return (
          <ProgressBlock
            label={block.label}
            value={block.value}
            max={block.max}
          />
        );
      case "table":
        return <TableBlock columns={block.columns} rows={block.rows} />;
      case "text":
        return <TextBlock markdown={block.markdown} />;
    }
  };

  return (
    <div className="text-row min-w-0 space-y-5">
      {blocks.map((block, index) => (
        <div key={`${index}-${block.type}`} className="min-w-0">
          {renderBlock(block, index)}
        </div>
      ))}
    </div>
  );
}
