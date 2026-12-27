import { touchMessages } from "../approvals/touch-messages";
import type { Tx } from "./with-instance-lock";

/** Puts the assistant's one reaction on a message, or takes it back with null. */
export async function setAssistantReaction(
  tx: Tx,
  {
    instanceId,
    id,
    emoji,
  }: { instanceId: string; id: string; emoji: string | null },
): Promise<void> {
  const target = { messageId: id, bubbleKey: "", actor: "assistant" } as const;
  if (emoji) {
    await tx.messageReaction.upsert({
      where: { messageId_bubbleKey_actor: target },
      create: { ...target, instanceId, emoji, seenAt: new Date() },
      update: { emoji, seenAt: new Date() },
    });
  } else {
    await tx.messageReaction.deleteMany({ where: { ...target, instanceId } });
  }
  await touchMessages(tx, { instanceId, ids: [id] });
}
