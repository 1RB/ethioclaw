import type { ApprovalStatus, Prisma } from "~/generated/prisma/client";

export interface ActedInput {
  /** `content` of every reply of the turn, and of its hidden delegate rows. */
  contents: Prisma.JsonValue[];
  /** Every approval those replies asked for. */
  approvals: Array<{ id: string; status: ApprovalStatus }>;
}

/**
 * Whether a turn changed anything outside the conversation. Reads stored data
 * only. True if a tool part or a crew member's call has the effect "change" or
 * none at all, or if an approval is executing, approved or failed. Reads,
 * skipped calls, and calls held for an approval that never ran don't count.
 */
export function didAct(_input: ActedInput): boolean {
  throw new Error("didAct is not built yet");
}
