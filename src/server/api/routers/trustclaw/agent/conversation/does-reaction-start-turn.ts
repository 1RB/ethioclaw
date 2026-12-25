import type { ReactionEmoji } from "../../../conversation/thread-message";
import { getRunStatus } from "../run-status";
import { storedContent } from "../stored-content.schema";
import type { Tx } from "./with-instance-lock";

/** A question mark at the end, whatever closes the sentence after it. */
const ENDS_WITH_QUESTION = /[?？፧]["'”’)\]*_\s]*$/;

/**
 * Whether a user's reaction to a reply asks for an answer: ❓ always does, 👍
 * only on the newest reply when that ends with a question and has no undecided
 * approval. Ask under the lock.
 */
export async function doesReactionStartTurn(
  tx: Tx,
  {
    instanceId,
    messageId,
    emoji,
  }: { instanceId: string; messageId: string; emoji: ReactionEmoji },
): Promise<boolean> {
  if (emoji !== "❓" && emoji !== "👍") return false;

  const reply = await tx.message.findFirst({
    where: { id: messageId, instanceId, role: "assistant", replacedAt: null },
    select: {
      content: true,
      createdAt: true,
      runStatus: true,
      heartbeatAt: true,
    },
  });
  if (!reply) return false;
  if (emoji === "❓") return true;
  if (getRunStatus(reply) === "running") return false;

  // Whatever was said since, the question isn't what they would answer now.
  const newer = await tx.message.findFirst({
    where: {
      instanceId,
      messageType: "regular",
      replacedAt: null,
      deletedAt: null,
      createdAt: { gt: reply.createdAt },
    },
    select: { id: true },
  });
  if (newer) return false;

  const text = storedContent
    .parse(reply.content)
    .flatMap((part) => (part.type === "text" ? [part.text] : []))
    .at(-1);
  if (!text || !ENDS_WITH_QUESTION.test(text)) return false;

  const undecided = await tx.approval.findFirst({
    where: {
      instanceId,
      messageId,
      status: "pending",
      expiresAt: { gt: new Date() },
    },
    select: { id: true },
  });
  return undecided === null;
}
