import { reactionEmoji } from "../../../conversation/thread-message";
import { doesReactionStartTurn } from "./does-reaction-start-turn";
import { queueNote } from "./queue-note";
import type { Tx } from "./with-instance-lock";

/** How long a reaction can still be changed before it has an effect. */
export const REACTION_GRACE_MS = 1_500;

/**
 * Settles the user's reactions whose `effectAfter` has passed, and is the only
 * place that does. One that starts a turn, judged again now, is queued as a note
 * and marked as seen. A silent one only gets `effectAfter` cleared, so that the
 * next batch tells the model. Reactions still within their grace are left alone.
 * Call it under the lock before looking for waiting messages: when claiming a
 * run, when taking a batch and when releasing one.
 */
export async function queueDueReactions(
  tx: Tx,
  { instanceId }: { instanceId: string },
): Promise<{ queuedIds: string[] }> {
  const now = new Date();
  const due = await tx.messageReaction.findMany({
    where: { instanceId, actor: "user", effectAfter: { lte: now } },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      messageId: true,
      bubbleKey: true,
      emoji: true,
      message: { select: { turnId: true } },
    },
  });

  const queuedIds: string[] = [];
  for (const { id, messageId, bubbleKey, emoji, message } of due) {
    const known = reactionEmoji.safeParse(emoji);
    const startsTurn =
      known.success &&
      (await doesReactionStartTurn(tx, {
        instanceId,
        messageId,
        emoji: known.data,
      }));
    if (startsTurn) {
      const note = await queueNote(tx, {
        instanceId,
        turnId: message.turnId,
        reason: { type: "reaction", messageId, bubbleKey, emoji },
        guard: "ask",
      });
      if (note.isNew) queuedIds.push(note.id);
    }
    await tx.messageReaction.update({
      where: { id },
      data: { effectAfter: null, ...(startsTurn && { seenAt: now }) },
    });
  }
  return { queuedIds };
}
