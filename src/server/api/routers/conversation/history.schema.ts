import { z } from "zod";
import { cardState } from "./card-state";
import { threadMessage } from "./thread-message";

export const historyInput = z.object({
  /** From `nextCursor`. */
  cursor: z.string().max(200).nullish(),
  limit: z.number().int().min(1).max(200).default(30),
  /** Goes on past `limit`, up to 200, until this message is included. */
  untilId: z.string().optional(),
});
export type HistoryInput = z.infer<typeof historyInput>;

export const historyOutput = z.object({
  /** Oldest first. */
  messages: z.array(threadMessage),
  nextCursor: z.string().nullable(),
  lastReadAt: z.date().nullable(),
  /** Every approval these messages show. */
  cards: z.array(cardState),
  /** Every to-do that is still open, whether or not these messages show it. */
  openSuggestionIds: z.array(z.string()),
  /** Where `changes` continues from. */
  since: z.string(),
});
export type HistoryOutput = z.infer<typeof historyOutput>;
