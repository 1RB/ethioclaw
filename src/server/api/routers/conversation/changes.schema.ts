import { z } from "zod";
import { cardState } from "./card-state";
import { liveAct } from "./live-act";
import { threadMessage } from "./thread-message";

export const changesInput = z.object({
  /** `since` of the history page or of the previous answer. */
  since: z.string().max(200),
});
export type ChangesInput = z.infer<typeof changesInput>;

export const changesOutput = z.object({
  /**
   * Everything touched since then, with some overlap, plus the newest reply and
   * any reply that is running.
   */
  messages: z.array(threadMessage),
  removedIds: z.array(z.string()),
  run: z
    .object({
      runId: z.string(),
      /** Null while it is still getting ready. */
      replyId: z.string().nullable(),
      /** The live step, such as "Checking Gmail". */
      label: z.string().nullable(),
      act: liveAct.nullable(),
      startedAt: z.date(),
    })
    .nullable(),
  /** Messages or due reactions wait and nothing is running. Send a kick. */
  waiting: z.boolean(),
  /** Approvals that changed since then. */
  cards: z.array(cardState),
  /** Every undecided approval, whether or not its message is loaded. */
  pending: z.array(cardState),
  /** Every to-do that is still open, not only those that changed. */
  openSuggestionIds: z.array(z.string()),
  since: z.string(),
});
export type ChangesOutput = z.infer<typeof changesOutput>;
