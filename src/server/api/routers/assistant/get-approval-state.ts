import type { ApprovalStatus } from "~/generated/prisma/enums";
import type { ApprovalState } from "./approval-state.schema";

/** Longer than any host lets the approving request run. */
const EXECUTION_LIMIT_MS = 6 * 60 * 1000;

export const INTERRUPTED_MESSAGE =
  "This was interrupted, so it may or may not have gone through. Check the app before trying again.";

interface StoredApproval {
  status: ApprovalStatus;
  expiresAt: Date;
  decidedAt: Date | null;
}

/**
 * The stored status plus the two states nothing writes down: a request nobody
 * answered in time, and an approved call whose run was cut off.
 */
export function getApprovalState({
  status,
  expiresAt,
  decidedAt,
}: StoredApproval): ApprovalState {
  if (status === "pending" && expiresAt <= new Date()) return "expired";
  if (
    status === "executing" &&
    decidedAt &&
    Date.now() - decidedAt.getTime() > EXECUTION_LIMIT_MS
  ) {
    return "interrupted";
  }
  return status;
}
