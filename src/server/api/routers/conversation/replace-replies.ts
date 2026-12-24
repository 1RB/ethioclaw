import { reopenTurn } from "../trustclaw/agent/conversation/reopen-turn";
import type { Tx } from "../trustclaw/agent/conversation/with-instance-lock";
import type { LoadedTurn } from "./load-turn";

/**
 * Puts replies of a turn aside, so that its messages are answered again.
 * Only for a turn that did nothing, checked under the same lock.
 */
export async function replaceReplies(
  tx: Tx,
  {
    instanceId,
    turn: { replyIds, turnId },
    exceptIds = [],
  }: {
    instanceId: string;
    turn: Pick<LoadedTurn, "turnId" | "replyIds">;
    exceptIds?: string[];
  },
): Promise<{ reopenedIds: string[]; withdrewIds: string[] }> {
  const unsent = await tx.message.findMany({
    where: { instanceId, turnId, deletedAt: { not: null } },
    select: { id: true },
  });
  const reopenedIds = new Set<string>();
  const withdrewIds: string[] = [];
  for (const replyId of replyIds) {
    const result = await reopenTurn(tx, {
      instanceId,
      replyId,
      as: "replaced",
      exceptIds: [...exceptIds, ...unsent.map(({ id }) => id)],
    });
    result.reopenedIds.forEach((id) => reopenedIds.add(id));
    withdrewIds.push(...result.withdrewIds);
  }
  // What the assistant reacted to is answered anew.
  await tx.messageReaction.deleteMany({
    where: { instanceId, actor: "assistant", message: { turnId } },
  });
  return { reopenedIds: [...reopenedIds], withdrewIds };
}
