import type { PanelBlock } from "~/server/api/routers/trustclaw/agent/tools/panel-save.schema";
import { formatNumber } from "../panel/format-number";

/** A longer label would push the number out of its one line. */
const MAX_LABEL = 14;

const withLabel = (label: string, value: string) =>
  label.length <= MAX_LABEL ? `${label} ${value}` : value;

/** What a panel says in a few words, from its first block. Null if that has none. */
export function getPanelFact([block]: PanelBlock[]): string | null {
  switch (block?.type) {
    case "checklist": {
      const done = block.items.filter((item) => item.done).length;
      return `${done} of ${block.items.length} done`;
    }
    case "progress":
      return withLabel(
        block.label,
        `${formatNumber(block.value)} of ${formatNumber(block.max)}`,
      );
    case "stats": {
      const [first, ...others] = block.items;
      if (!first) return null;
      return others.length > 0
        ? withLabel(first.label, first.value)
        : first.value;
    }
    case "list":
      return block.items.length === 1
        ? "1 item"
        : `${block.items.length} items`;
    case "table":
      return block.rows.length === 1 ? "1 row" : `${block.rows.length} rows`;
    default:
      return null;
  }
}
