import { getLiveRunId } from "../../../conversation/get-live-run-id";
import { continueAfterApprovals } from "../approvals/continue-after-approvals";
import { findWaiting } from "./find-waiting";
import { queueDueReactions } from "./queue-due-reactions";
import type { LockedInstance, Tx } from "./with-instance-lock";

/**
 * Takes the ability to act away from replies whose run went silent. Its process
 * may only have been frozen, and would otherwise carry on beside the new run.
 */
async function fenceOldReplies(tx: Tx, instanceId: string): Promise<void> {
  const fenced = await tx.message.updateManyAndReturn({
    where: {
      instanceId,
      role: "assistant",
      runStatus: "running",
      source: { not: "cron" },
    },
    data: { runId: null, runStatus: "stopped" },
    select: { id: true, messageType: true },
  });
  for (const { id, messageType } of fenced) {
    if (messageType !== "regular") continue;
    await continueAfterApprovals(tx, { instanceId, target: { replyId: id } });
  }
}

/**
 * Makes `runId` the conversation's one run, if none is alive and something waits
 * for an answer. Call it under the lock that added the message, so that a run
 * that is just ending either sees the message or leaves the claim to this one.
 */
export async function claimConversation(
  tx: Tx,
  instance: LockedInstance,
  runId: string,
): Promise<boolean> {
  if (getLiveRunId(instance)) return false;

  const instanceId = instance.id;
  await fenceOldReplies(tx, instanceId);
  await queueDueReactions(tx, { instanceId });
  const isWaiting = (await findWaiting(tx, instanceId)).length > 0;

  await tx.composioClawInstance.update({
    where: { id: instanceId },
    data: {
      activeRunId: isWaiting ? runId : null,
      activeRunHeartbeatAt: isWaiting ? new Date() : null,
      stopRequestedReplyId: null,
    },
  });
  return isWaiting;
}
