import type { ReactionEmoji } from "../../../conversation/thread-message";
import type { Tx } from "./with-instance-lock";

/**
 * Whether a user's reaction to a reply asks for an answer: ❓ always does, 👍
 * only on the newest reply when that ends with a question and has no undecided
 * approval. Ask under the lock.
 */
export function doesReactionStartTurn(
  _tx: Tx,
  _params: { instanceId: string; messageId: string; emoji: ReactionEmoji },
): Promise<boolean> {
  throw new Error("doesReactionStartTurn is not built yet");
}
