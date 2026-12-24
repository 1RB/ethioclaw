import type { Tx } from "../conversation/with-instance-lock";

export interface WithdrawApprovalsParams {
  instanceId: string;
  /** "replaced" when the assistant makes a corrected request instead. */
  as: "withdrawn" | "replaced";
  target: { replyIds: string[] } | { approvalId: string };
}

/**
 * Withdraws undecided approvals and returns the ids of those it caught. It is
 * one conditional statement, so one that is being approved right now is either
 * withdrawn or runs, never both.
 */
export function withdrawApprovals(
  _tx: Tx,
  _params: WithdrawApprovalsParams,
): Promise<string[]> {
  throw new Error("withdrawApprovals is not built yet");
}
