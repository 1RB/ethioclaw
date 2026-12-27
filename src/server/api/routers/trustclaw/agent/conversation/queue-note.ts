import type { MessageGuard } from "~/generated/prisma/client";
import { addMessage } from "./add-message";
import { parseNoteReason, type NoteReason } from "./note-reason.schema";
import type { Tx } from "./with-instance-lock";

export type { NoteReason };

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
  /**
   * The running reply that deals with it already. The note then only records it,
   * and waits for an answer again if that reply is cut short.
   */
  takenBy?: string;
}

function getNoteId(reason: NoteReason): string {
  switch (reason.type) {
    case "approvals_decided":
      return `cont-${reason.replyId}-${reason.round}`;
    case "approval_decided":
      return `cont-${reason.approvalId}`;
    case "keep_going":
      return `keep-${reason.replyId}`;
    case "edited":
      return `edit-${reason.messageId}-${Date.now()}`;
    case "unsent":
      return `unsent-${reason.messageId}`;
    case "reaction":
      return `react-${reason.messageId}-${reason.bubbleKey}-${reason.emoji}`;
    case "app_connected":
      return `conn-${reason.replyId}-${reason.toolkit}`;
  }
}

/**
 * A second edit before the first was answered needs no note of its own: the one
 * that waits has the older text, and the new text is read when it is answered.
 */
async function findWaitingEdit(
  tx: Tx,
  instanceId: string,
  messageId: string,
): Promise<string | null> {
  const waiting = await tx.message.findMany({
    where: { instanceId, messageType: "note", needsReply: true },
    select: { id: true, contextNote: true },
  });
  const found = waiting.find(({ contextNote }) => {
    const reason = parseNoteReason(contextNote);
    return reason?.type === "edited" && reason.messageId === messageId;
  });
  return found?.id ?? null;
}

/**
 * Queues something for the model to answer that the user didn't type. The id
 * comes from the reason: `cont-<replyId>-<round>`, `cont-<approvalId>`,
 * `keep-<replyId>`, `edit-<messageId>-<time>`, `unsent-<messageId>`,
 * `react-<messageId>-<bubbleKey>-<emoji>`, `conn-<replyId>-<toolkit>`.
 * So the same thing is queued once, however often it is asked for.
 */
export async function queueNote(
  tx: Tx,
  { instanceId, turnId, reason, guard, takenBy }: QueueNoteParams,
): Promise<{ id: string; isNew: boolean }> {
  if (reason.type === "edited") {
    const waitingId = await findWaitingEdit(tx, instanceId, reason.messageId);
    if (waitingId) return { id: waitingId, isNew: false };
  }

  const isFromTelegram =
    turnId !== null &&
    (await tx.message.count({
      where: { instanceId, turnId, role: "user", source: "telegram" },
    })) > 0;
  const { id, isNew } = await addMessage(tx, {
    id: getNoteId(reason),
    instanceId,
    role: "user",
    messageType: "note",
    source: isFromTelegram ? "telegram" : "web",
    content: [],
    contextNote: JSON.stringify(reason),
    ...(turnId !== null && { turnId }),
    guard,
    needsReply: takenBy === undefined,
  });
  if (isNew && takenBy !== undefined) {
    await tx.message.update({
      where: { id },
      data: { answeredById: takenBy },
    });
  }
  if (!isNew && reason.type === "keep_going") {
    // A stop before its reply began set it aside. This asks for it again.
    await tx.message.updateMany({
      where: { id, needsReply: false, answeredById: null },
      data: { needsReply: true },
    });
  }
  return { id, isNew };
}
