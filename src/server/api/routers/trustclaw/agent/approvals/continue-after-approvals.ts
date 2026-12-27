import type { ApprovalState } from "../../../assistant/approval-state.schema";
import { getApprovalState } from "../../../assistant/get-approval-state";
import { queueNote, type NoteReason } from "../conversation/queue-note";
import type { Tx } from "../conversation/with-instance-lock";
import { getRunStatus } from "../run-status";

const RAN: ApprovalState[] = ["approved", "failed", "interrupted"];

const stateSelect = {
  status: true,
  expiresAt: true,
  decidedAt: true,
  error: true,
} as const;

interface ContinueParams {
  instanceId: string;
  target: { replyId: string } | { approvalId: string };
  /**
   * The running reply in which they approved it by typing. It goes on by itself,
   * so nothing else has to answer.
   */
  continuedBy?: string;
}

/**
 * Queues the note that lets the assistant carry on, once a reply has ended, none
 * of its approvals is executing, and one more of them ran or failed. One that
 * still waits for a decision holds nothing back. Call it under the lock both when
 * an approval is settled and when a reply ends; whichever comes last queues it. An
 * approval without a `messageId`, from before that was recorded, is named by its
 * own id and continues by itself once it ran or failed. Then call
 * `ensureAnswered`.
 */
export async function continueAfterApprovals(
  tx: Tx,
  { instanceId, target, continuedBy }: ContinueParams,
): Promise<{ queued: boolean }> {
  const queue = async (reason: NoteReason, turnId: string | null) => {
    const by = continuedBy
      ? await tx.message.findFirst({
          where: { id: continuedBy, instanceId },
          select: { turnId: true },
        })
      : null;
    const { isNew } = await queueNote(tx, {
      instanceId,
      turnId: by ? by.turnId : turnId,
      reason,
      guard: "none",
      ...(by && { takenBy: continuedBy }),
    });
    return { queued: isNew && !by };
  };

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
        continuedBy,
      });
    }
    if (!RAN.includes(getApprovalState(approval))) return { queued: false };
    return queue(
      { type: "approval_decided", approvalId: target.approvalId },
      null,
    );
  }

  const { replyId } = target;
  const reply = await tx.message.findFirst({
    where: { id: replyId, instanceId, role: "assistant" },
    select: {
      turnId: true,
      replacedAt: true,
      runStatus: true,
      heartbeatAt: true,
    },
  });
  if (!reply || reply.replacedAt) return { queued: false };
  if (getRunStatus(reply) === "running" && replyId !== continuedBy) {
    return { queued: false };
  }

  const approvals = await tx.approval.findMany({
    where: { instanceId, messageId: replyId },
    select: stateSelect,
  });
  const states = approvals.map(getApprovalState);
  if (states.includes("executing")) return { queued: false };

  // The number that ran names the round: asking twice queues one note, while a
  // request that runs later brings the next one.
  const round = states.filter((state) => RAN.includes(state)).length;
  if (round === 0) return { queued: false };
  return queue({ type: "approvals_decided", replyId, round }, reply.turnId);
}
