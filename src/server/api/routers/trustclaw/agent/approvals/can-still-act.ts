import type { Tx } from "../conversation/with-instance-lock";
import type { GateContext } from "./gate-context";

/**
 * Whether the run still owns its reply and nothing newer of theirs waits. Call
 * it under the lock, right before something is asked for or approved.
 */
export async function canStillAct(
  tx: Tx,
  {
    instanceId,
    replyId,
    runId,
    turnId,
  }: Pick<GateContext, "instanceId" | "replyId" | "runId" | "turnId">,
): Promise<boolean> {
  const reply = await tx.message.findFirst({
    where: { id: replyId, instanceId, runId, replacedAt: null },
    select: { id: true },
  });
  if (!reply) return false;
  // A scheduled run belongs to no turn and isn't meant by what they type.
  if (turnId === null) return true;
  const newer = await tx.message.findFirst({
    where: {
      instanceId,
      role: "user",
      messageType: "regular",
      needsReply: true,
    },
    select: { id: true },
  });
  return newer === null;
}
