/**
 * Makes sure waiting messages and reactions get an answer when no client picks
 * them up: after the response is sent it waits 2s, which is longer than
 * REACTION_GRACE_MS, calls `queueDueReactions`, then starts a run if anything
 * waits and nothing is running. Call it last, outside the lock. Returns at once.
 */
export function ensureAnswered(_instanceId: string): void {
  throw new Error("ensureAnswered is not built yet");
}
