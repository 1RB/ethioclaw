import type { PanelBlock } from "~/server/api/routers/trustclaw/agent/tools/panel-save.schema";
import { formatNumber } from "../panel/format-number";

/** What a panel says in a few words, from its first block. Null if that has none. */
export function getPanelFact([block]: PanelBlock[]): string | null {
  switch (block?.type) {
    case "checklist": {
      const done = block.items.filter((item) => item.done).length;
      return `${done} of ${block.items.length} done`;
    }
    case "progress":
      return `${formatNumber(block.value)} of ${formatNumber(block.max)}`;
    case "stats":
      return block.items[0]?.value ?? null;
    case "list":
      return block.items.length === 1
        ? "1 item"
        : `${block.items.length} items`;
    default:
      return null;
  }
}
