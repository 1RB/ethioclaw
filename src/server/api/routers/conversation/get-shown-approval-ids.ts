import { z } from "zod";
import type { ThreadMessage } from "./thread-message";

const heldOutput = z.object({ approvalId: z.string() });
const crewOutput = z.object({
  waitingForApproval: z.array(heldOutput).catch([]),
  calls: z.array(z.object({ approvalId: z.string().optional() })).catch([]),
});

/** The approvals that messages show or refer to. */
export function getShownApprovalIds(messages: ThreadMessage[]): string[] {
  const ids = messages.flatMap(({ parts, quote }) => [
    ...(quote?.approvalId ? [quote.approvalId] : []),
    ...parts.flatMap((part) => {
      if (part.type === "text") return part.whilePending ?? [];
      if (part.type !== "dynamic-tool" || !part.output) return [];
      if (part.toolName === "delegate") {
        const crew = crewOutput.safeParse(part.output);
        if (!crew.success) return [];
        return [
          ...crew.data.waitingForApproval.map(({ approvalId }) => approvalId),
          ...crew.data.calls.flatMap(({ approvalId }) => approvalId ?? []),
        ];
      }
      const held = heldOutput.safeParse(part.output);
      return held.success ? [held.data.approvalId] : [];
    }),
  ]);
  return [...new Set(ids)];
}
