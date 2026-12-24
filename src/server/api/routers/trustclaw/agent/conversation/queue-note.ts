import type { MessageGuard } from "~/generated/prisma/client";
import type { Tx } from "./with-instance-lock";

export type NoteReason =
  /** Every approval of a reply was decided. */
  | { type: "approvals_decided"; replyId: string; round: number }
  /** An approval that no reply is known for was decided. */
  | { type: "approval_decided"; approvalId: string }
  /** "Keep going" on a reply that ended early. */
  | { type: "keep_going"; replyId: string }
  /** `previousText` as it was. What had been done is worked out when the note is read. */
  | { type: "edited"; messageId: string; previousText: string }
  | { type: "unsent"; messageId: string }
  | { type: "reaction"; messageId: string; bubbleKey: string; emoji: string };

export interface QueueNoteParams {
  instanceId: string;
  /**
   * The turn it belongs to. Its guard and its Telegram origin carry over. Null
   * starts a new one, for replies that belong to none: scheduled ones and those
   * from before turns were recorded.
   */
  turnId: string | null;
  reason: NoteReason;
  /** Raises the guard of the turn. It never lowers it. */
  guard: MessageGuard;
}

/**
 * Queues something for the model to answer that the user didn't type. The id
 * comes from the reason: `cont-<replyId>-<round>`, `cont-<approvalId>`,
 * `keep-<replyId>`, `edit-<messageId>-<time>`, `unsent-<messageId>`,
 * `react-<messageId>-<emoji>`.
 * So the same thing is queued once, however often it is asked for.
 */
export function queueNote(
  _tx: Tx,
  _params: QueueNoteParams,
): Promise<{ id: string; isNew: boolean }> {
  throw new Error("queueNote is not built yet");
}
