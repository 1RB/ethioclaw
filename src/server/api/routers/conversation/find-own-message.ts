import type { Tx } from "../trustclaw/agent/conversation/with-instance-lock";

/** A message the user wrote in this instance's thread, unsent ones included. */
export function findOwnMessage(
  tx: Tx,
  { instanceId, id }: { instanceId: string; id: string },
) {
  return tx.message.findFirst({
    where: { id, instanceId, role: "user", messageType: "regular" },
    select: {
      id: true,
      role: true,
      content: true,
      contextNote: true,
      runStatus: true,
      turnId: true,
      needsReply: true,
      answeredById: true,
      editedAt: true,
      deletedAt: true,
      createdAt: true,
    },
  });
}
