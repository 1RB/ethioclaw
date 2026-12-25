import type { Tx } from "./with-instance-lock";

/** The messages and notes that no reply has taken yet, oldest first. */
export function findWaiting(tx: Tx, instanceId: string) {
  return tx.message.findMany({
    where: { instanceId, role: "user", needsReply: true, deletedAt: null },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      turnId: true,
      messageType: true,
      source: true,
      guard: true,
      contextNote: true,
      createdAt: true,
    },
  });
}

export type WaitingMessage = Awaited<ReturnType<typeof findWaiting>>[number];
