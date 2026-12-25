import type { Tx } from "../conversation/with-instance-lock";
import { touchMessages } from "./touch-messages";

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
export async function withdrawApprovals(
  tx: Tx,
  { instanceId, as, target }: WithdrawApprovalsParams,
): Promise<string[]> {
  const now = new Date();
  const caught = await tx.approval.updateManyAndReturn({
    where: {
      instanceId,
      status: "pending",
      expiresAt: { gt: now },
      ...("replyIds" in target
        ? { messageId: { in: target.replyIds } }
        : { id: target.approvalId }),
    },
    data: { status: as, decidedAt: now },
    select: { id: true, messageId: true },
  });
  await touchMessages(tx, {
    instanceId,
    ids: caught.flatMap(({ messageId }) => messageId ?? []),
  });
  return caught.map(({ id }) => id);
}
