import { after } from "next/server";
import { answerWaiting } from "../trustclaw/agent/conversation/answer-waiting";

/** Longer than REACTION_GRACE_MS, and long enough for a client to go first. */
const DELAY_MS = 2_000;

/**
 * Makes sure waiting messages and reactions get an answer when no client picks
 * them up: after the response is sent it waits 2s, which is longer than
 * REACTION_GRACE_MS, calls `queueDueReactions`, then starts a run if anything
 * waits and nothing is running. Call it last, outside the lock. Returns at once.
 */
export function ensureAnswered(instanceId: string): void {
  after(async () => {
    await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
    try {
      await answerWaiting(instanceId);
    } catch (error) {
      console.error("[agent] answering what waits failed:", error);
    }
  });
}
