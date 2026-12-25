import type { ApprovalState } from "../../../assistant/approval-state.schema";
import { getApprovalState } from "../../../assistant/get-approval-state";
import { queueNote } from "../conversation/queue-note";
import type { Tx } from "../conversation/with-instance-lock";
import { getRunStatus } from "../run-status";

const OPEN: ApprovalState[] = ["pending", "executing"];
const RAN: ApprovalState[] = ["approved", "failed", "interrupted"];

const stateSelect = {
  status: true,
  expiresAt: true,
  decidedAt: true,
  error: true,
} as const;

/**
 * Queues the note that lets the assistant carry on, once a reply has ended, none
 * of its approvals is undecided or executing, and at least one ran or failed.
 * Call it under the lock both when an approval is settled and when a reply ends;
 * whichever comes last queues it. An approval without a `messageId`, from before
 * that was recorded, is named by its own id and continues by itself once it ran
 * or failed. Then call `ensureAnswered`.
 */
export async function continueAfterApprovals(
  tx: Tx,
  {
    instanceId,
    target,
  }: {
    instanceId: string;
    target: { replyId: string } | { approvalId: string };
  },
): Promise<{ queued: boolean }> {
  if ("approvalId" in target) {
    const approval = await tx.approval.findFirst({
      where: { id: target.approvalId, instanceId },
      select: { messageId: true, ...stateSelect },
    });
    if (!approval) return { queued: false };
    if (approval.messageId) {
      return continueAfterApprovals(tx, {
        instanceId,
        target: { replyId: approval.messageId },
      });
    }
    if (!RAN.includes(getApprovalState(approval))) return { queued: false };
    const { isNew } = await queueNote(tx, {
      instanceId,
      turnId: null,
      reason: { type: "approval_decided", approvalId: target.approvalId },
      guard: "none",
    });
    return { queued: isNew };
  }

  const reply = await tx.message.findFirst({
    where: { id: target.replyId, instanceId, role: "assistant" },
    select: {
      turnId: true,
      replacedAt: true,
      runStatus: true,
      heartbeatAt: true,
    },
  });
  if (!reply || reply.replacedAt || getRunStatus(reply) === "running") {
    return { queued: false };
  }

  const approvals = await tx.approval.findMany({
    where: { instanceId, messageId: target.replyId },
    select: stateSelect,
  });
  const states = approvals.map(getApprovalState);
  if (states.some((state) => OPEN.includes(state))) return { queued: false };

  // The number that ran names the round: asking twice queues one note, while a
  // request that runs later brings the next one.
  const round = states.filter((state) => RAN.includes(state)).length;
  if (round === 0) return { queued: false };

  const { isNew } = await queueNote(tx, {
    instanceId,
    turnId: reply.turnId,
    reason: { type: "approvals_decided", replyId: target.replyId, round },
    guard: "none",
  });
  return { queued: isNew };
}
