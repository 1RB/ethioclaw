import { z } from "zod";
import {
  messageQuote,
  sendAction,
} from "~/server/api/routers/conversation/send-message.schema";
import { threadFilePart } from "~/server/api/routers/conversation/thread-message";

export const storedEntry = z.object({
  id: z.string().uuid(),
  text: z.string(),
  /** Uploaded already, so what is left of them here is enough to send them. */
  files: z.array(threadFilePart).default([]),
  quote: messageQuote.optional(),
  /** What the quoted bubble says, to show before the server answers. */
  excerpt: z.string().optional(),
  action: sendAction.optional(),
  typedAt: z.number(),
  /** The last time the user wanted it sent. Older than the limit, it waits for a tap. */
  confirmedAt: z.number(),
  isFailed: z.boolean(),
});
type StoredEntry = z.infer<typeof storedEntry>;

export interface OutboxEntry extends Omit<StoredEntry, "isFailed"> {
  state: "queued" | "sending" | "accepted" | "failed" | "held_back";
  /** A try was made, so the server may have it although no answer came back. */
  hasLeft: boolean;
  /** Its text was changed after that. */
  needsEdit: boolean;
}

export function toStored({
  hasLeft: _hasLeft,
  needsEdit: _needsEdit,
  state,
  ...entry
}: OutboxEntry): StoredEntry {
  return { ...entry, isFailed: state === "failed" };
}
