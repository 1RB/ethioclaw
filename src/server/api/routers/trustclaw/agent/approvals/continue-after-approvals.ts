import type { Tx } from "../conversation/with-instance-lock";

/**
 * Queues the note that lets the assistant carry on, once a reply has ended, none
 * of its approvals is undecided or executing, and at least one ran or failed.
 * Call it under the lock both when an approval is settled and when a reply ends;
 * whichever comes last queues it. An approval without a `messageId`, from before
 * that was recorded, is named by its own id and continues by itself once it ran
 * or failed. Then call `ensureAnswered`.
 */
export function continueAfterApprovals(
  _tx: Tx,
  _params: {
    instanceId: string;
    target: { replyId: string } | { approvalId: string };
  },
): Promise<{ queued: boolean }> {
  throw new Error("continueAfterApprovals is not built yet");
}
