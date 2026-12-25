import type { Tx } from "../trustclaw/agent/conversation/with-instance-lock";

/** Asks a reply to stop. Whichever process writes it notices, and starts no more changes. */
export async function requestStop(
  tx: Tx,
  { instanceId, replyId }: { instanceId: string; replyId: string },
): Promise<void> {
  await tx.composioClawInstance.update({
    where: { id: instanceId },
    data: { stopRequestedReplyId: replyId },
  });
}
