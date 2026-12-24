import type { Tx } from "../trustclaw/agent/conversation/with-instance-lock";

/** Lets clients load messages again that quote this one, as it came or went. */
export async function touchQuotes(
  tx: Tx,
  { instanceId, id }: { instanceId: string; id: string },
): Promise<void> {
  await tx.message.updateMany({
    where: { instanceId, quotedMessageId: id },
    data: { updatedAt: new Date() },
  });
}
