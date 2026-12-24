import type { ReactionEmoji } from "~/server/api/routers/conversation/thread-message";
import type { ThreadItem } from "../contract";

export interface MyReaction {
  /** What to show. For a failed change it is what the user wanted, or what was to go. */
  emoji: ReactionEmoji;
  /** Set when the change didn't reach the server: what to ask for again. */
  retry: { emoji: ReactionEmoji | null } | null;
}

/** The user's own reaction to one bubble, unconfirmed changes included. */
export function getMyReaction(
  { reactions, reactionDelivery }: ThreadItem,
  bubbleKey: string,
): MyReaction | null {
  const saved =
    reactions.flatMap((reaction) =>
      reaction.actor === "user" && reaction.bubbleKey === bubbleKey
        ? [reaction.emoji]
        : [],
    )[0] ?? null;
  const change = reactionDelivery[bubbleKey];
  const emoji =
    change?.state === "failed"
      ? (change.emoji ?? saved)
      : change
        ? change.emoji
        : saved;
  if (!emoji) return null;
  return {
    emoji,
    retry: change?.state === "failed" ? { emoji: change.emoji } : null,
  };
}
