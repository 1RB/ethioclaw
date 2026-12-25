import { z } from "zod";
import type { ApprovalStatus, Prisma } from "~/generated/prisma/client";
import { storedContent, type StoredToolPart } from "../stored-content.schema";
import { delegateCall } from "../tools/delegate.schema";

export interface ActedInput {
  /** `content` of every reply of the turn, and of its hidden delegate rows. */
  contents: Prisma.JsonValue[];
  /** Every approval those replies asked for. */
  approvals: Array<{ id: string; status: ApprovalStatus }>;
}

/** An approved call may have reached the other side from the moment it starts. */
const RAN: ApprovalStatus[] = ["executing", "approved", "failed"];

const crewOutput = z.object({ calls: z.array(delegateCall) });

/**
 * Whether a turn changed anything outside the conversation. Reads stored data
 * only. True if a tool part or a crew member's call has the effect "change" or
 * none at all, or if an approval is executing, approved or failed. Reads,
 * skipped calls, and calls held for an approval that never ran don't count.
 */
export function didAct({ contents, approvals }: ActedInput): boolean {
  if (approvals.some(({ status }) => RAN.includes(status))) return true;
  const known = new Set(approvals.map(({ id }) => id));

  // A held call whose approval isn't known counts, as it could have run.
  const isUnknownRequest = (approvalId: unknown) =>
    typeof approvalId === "string" && !known.has(approvalId);

  const isAction = ({ toolName, effect, output }: StoredToolPart): boolean => {
    if (effect === undefined || effect === "change") return true;
    if (effect === "held") return isUnknownRequest(output.approvalId);
    if (toolName !== "delegate") return false;

    const crew = crewOutput.safeParse(output);
    if (!crew.success) return "calls" in output;
    return crew.data.calls.some(
      (call) =>
        call.effect === undefined ||
        call.effect === "change" ||
        (call.effect === "held" && isUnknownRequest(call.approvalId)),
    );
  };

  return contents.some((content) =>
    storedContent
      .parse(content)
      .some((part) => part.type === "dynamic-tool" && isAction(part)),
  );
}
