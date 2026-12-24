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
export function queueDueReactions(
  _tx: Tx,
  _params: { instanceId: string },
): Promise<{ queuedIds: string[] }> {
  throw new Error("queueDueReactions is not built yet");
}
