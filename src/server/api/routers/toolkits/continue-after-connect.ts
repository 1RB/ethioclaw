import moment from "moment";
import { queueNote } from "../trustclaw/agent/conversation/queue-note";
import type { Tx } from "../trustclaw/agent/conversation/with-instance-lock";
import type { FinishConnectInput } from "./finishConnect.schema";

/** Later than this, going on by itself would come as a surprise. */
const MAX_AGE_MINUTES = 60;

/**
 * Queues the request that a card's app was needed for, once. False if it has
 * nothing to go on with: the card is old or not the newest one for its app, what
 * it answers was unsent or changed, or it went on before. Call it under the lock.
 */
export async function continueAfterConnect(
  tx: Tx,
  { instanceId, replyId, toolkit }: FinishConnectInput & { instanceId: string },
): Promise<boolean> {
  const card = await tx.message.findFirst({
    where: {
      instanceId,
      role: "assistant",
      messageType: "regular",
      replacedAt: null,
      content: { array_contains: [{ type: "connect_card", toolkit }] },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, turnId: true, createdAt: true },
  });
  if (card?.id !== replyId || !card.turnId) return false;
  const isOld = moment(card.createdAt)
    .add(MAX_AGE_MINUTES, "minutes")
    .isBefore();
  if (isOld) return false;

  const request = await tx.message.count({
    where: { instanceId, answeredById: replyId, deletedAt: null },
  });
  if (request === 0) return false;

  const { id, isNew } = await queueNote(tx, {
    instanceId,
    turnId: card.turnId,
    reason: { type: "app_connected", replyId, toolkit },
    // They tapped Connect, not Send, so any change waits for them.
    guard: "ask",
  });
  // A second tab that asks before the answer began is told the same.
  return (
    isNew || (await tx.message.count({ where: { id, needsReply: true } })) > 0
  );
}
