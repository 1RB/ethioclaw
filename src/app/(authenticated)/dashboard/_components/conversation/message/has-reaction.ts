import type { ThreadItem } from "../contract";

/** Whether a bubble shows a reaction, which needs some space above it. */
export function hasReaction(
  { reactions, reactionDelivery }: ThreadItem,
  bubbleKey: string,
): boolean {
  return (
    reactions.some((reaction) => reaction.bubbleKey === bubbleKey) ||
    reactionDelivery[bubbleKey] !== undefined
  );
}
