import { z } from "zod";
import { bubbleKey, reactionEmoji } from "./thread-message";

export const reactInput = z.object({
  id: z.string().min(1),
  bubbleKey,
  /** Null takes the reaction back. */
  emoji: reactionEmoji.nullable(),
});
export type ReactInput = z.infer<typeof reactInput>;

export const reactOutput = z.object({
  /** A reply will follow, unless the reaction changes before it takes effect. */
  startsTurn: z.boolean(),
  /** The undecided approval to point at instead. */
  showCard: z.string().nullable(),
});
export type ReactOutput = z.infer<typeof reactOutput>;
