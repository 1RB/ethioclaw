import moment from "moment";
import { db } from "~/server/clients/db";
import { getApprovalState } from "../assistant/get-approval-state";
import { continueAfterApprovals } from "../trustclaw/agent/approvals/continue-after-approvals";
import { withInstanceLock } from "../trustclaw/agent/conversation/with-instance-lock";
import { ensureAnswered } from "./ensure-answered";

/**
 * An approved call whose process was killed settles only by its silence, so
 * nothing else would let the assistant carry on after it.
 */
export async function continueInterruptedApprovals(
  instanceId: string,
): Promise<void> {
  const executing = await db.approval.findMany({
    where: {
      instanceId,
      status: "executing",
      decidedAt: { gte: moment().subtract(1, "hour").toDate() },
    },
    select: {
      id: true,
      messageId: true,
      status: true,
      expiresAt: true,
      decidedAt: true,
      error: true,
    },
  });
  const interrupted = executing.filter(
    (approval) => getApprovalState(approval) === "interrupted",
  );
  if (interrupted.length === 0) return;

  const results = await withInstanceLock(instanceId, async (tx) => {
    const queued: boolean[] = [];
    for (const { id, messageId } of interrupted) {
      const result = await continueAfterApprovals(tx, {
        instanceId,
        target: messageId ? { replyId: messageId } : { approvalId: id },
      });
      queued.push(result.queued);
    }
    return queued;
  });
  if (results.includes(true)) ensureAnswered(instanceId);
}
