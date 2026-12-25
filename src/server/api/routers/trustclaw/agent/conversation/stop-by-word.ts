import { getLiveRunId } from "../../../conversation/get-live-run-id";
import type { LockedInstance, Tx } from "./with-instance-lock";

/**
 * Stops the reply being written and everything still waiting, since a stop word
 * is about all that was sent before it. Call it before adding the word itself.
 */
export async function stopByWord(
  tx: Tx,
  instance: LockedInstance,
): Promise<void> {
  const instanceId = instance.id;
  await tx.message.updateMany({
    where: { instanceId, role: "user", needsReply: true },
    data: { needsReply: false, runStatus: "stopped" },
  });
  // Neither may a reaction from before it start something.
  await tx.messageReaction.updateMany({
    where: { instanceId, actor: "user", effectAfter: { not: null } },
    data: { effectAfter: null },
  });

  const runId = getLiveRunId(instance);
  const reply =
    runId &&
    (await tx.message.findFirst({
      where: {
        instanceId,
        runId,
        role: "assistant",
        messageType: "regular",
        runStatus: "running",
      },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    }));
  if (reply) {
    await tx.composioClawInstance.update({
      where: { id: instanceId },
      data: { stopRequestedReplyId: reply.id },
    });
  }
}
