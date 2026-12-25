import { z } from "zod";
import type { ThreadToolPart } from "~/server/api/routers/conversation/thread-message";

const held = z.object({ approvalId: z.string() });
const crew = z.object({ waitingForApproval: z.array(held) });

/** The requests that a call made. */
export function getApprovalIds({ toolName, output }: ThreadToolPart): string[] {
  if (toolName === "delegate") {
    const parsed = crew.safeParse(output);
    return parsed.success
      ? parsed.data.waitingForApproval.map(({ approvalId }) => approvalId)
      : [];
  }
  const parsed = held.safeParse(output);
  return parsed.success ? [parsed.data.approvalId] : [];
}
