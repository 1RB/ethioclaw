import { z } from "zod";
import {
  messageQuote,
  sendAction,
  type OutgoingImage,
} from "~/server/api/routers/conversation/send-message.schema";

export const storedEntry = z.object({
  id: z.string().uuid(),
  text: z.string(),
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
  images: OutgoingImage[];
  state: "queued" | "sending" | "accepted" | "failed" | "held_back";
  /** A try was made, so the server may have it although no answer came back. */
  hasLeft: boolean;
  /** Its text was changed after that. */
  needsEdit: boolean;
}

export function toStored({
  images: _images,
  hasLeft: _hasLeft,
  needsEdit: _needsEdit,
  state,
  ...entry
}: OutboxEntry): StoredEntry {
  return { ...entry, isFailed: state === "failed" };
}
