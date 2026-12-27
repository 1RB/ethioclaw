import { z } from "zod";
import { connectToolkit } from "~/lib/connect-app";

/** Why the app asks for an answer. Stored as the `contextNote` of the note. */
export const noteReason = z.discriminatedUnion("type", [
  /** One or more approvals of a reply ran. `round` is how many have by now. */
  z.object({
    type: z.literal("approvals_decided"),
    replyId: z.string(),
    round: z.number().int(),
  }),
  /** An approval that no reply is known for was decided. */
  z.object({ type: z.literal("approval_decided"), approvalId: z.string() }),
  /** "Keep going" on a reply that ended early. */
  z.object({ type: z.literal("keep_going"), replyId: z.string() }),
  /** `previousText` as it was. What had been done is worked out when the note is read. */
  z.object({
    type: z.literal("edited"),
    messageId: z.string(),
    previousText: z.string(),
  }),
  z.object({ type: z.literal("unsent"), messageId: z.string() }),
  z.object({
    type: z.literal("reaction"),
    messageId: z.string(),
    bubbleKey: z.string(),
    emoji: z.string(),
  }),
  /** The app that the card in this reply asked for is connected now. */
  z.object({
    type: z.literal("app_connected"),
    replyId: z.string(),
    toolkit: connectToolkit,
  }),
]);
export type NoteReason = z.infer<typeof noteReason>;

/** Null once the text it repeated was cleared for good. */
export function parseNoteReason(contextNote: string | null): NoteReason | null {
  if (contextNote === null) return null;
  try {
    return noteReason.safeParse(JSON.parse(contextNote)).data ?? null;
  } catch {
    return null;
  }
}
