import type { Tx } from "../conversation/with-instance-lock";

/**
 * Marks messages as changed, for changes to what they show that are stored in
 * other rows. Clients find what to load again by this time.
 */
export async function touchMessages(
  tx: Tx,
  { instanceId, ids }: { instanceId: string; ids: string[] },
): Promise<void> {
  if (ids.length === 0) return;
  await tx.message.updateMany({
    where: { instanceId, id: { in: ids } },
    data: { updatedAt: new Date() },
  });
}
