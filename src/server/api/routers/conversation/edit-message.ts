import { toPrismaJson } from "../trustclaw/agent/context/build-context";
import { withdrawApprovals } from "../trustclaw/agent/approvals/withdraw-approvals";
import { queueNote } from "../trustclaw/agent/conversation/queue-note";
import {
  withInstanceLock,
  type Tx,
} from "../trustclaw/agent/conversation/with-instance-lock";
import type { EditOutput } from "./edit.schema";
import { findOwnMessage } from "./find-own-message";
import { isUnanswered, isWithinEditWindow } from "./get-message-options";
import { loadOneMessage } from "./load-one-message";
import { loadTurn } from "./load-turn";
import { requestStop } from "./request-stop";
import { replaceReplies } from "./replace-replies";
import { getText, replaceText } from "./replace-text";

export interface EditMessageParams {
  instanceId: string;
  id: string;
  text: string;
  /** Telegram's `edit_date`. An edit older than the stored one is ignored. */
  editedAt?: Date;
}

type EditOutcome = EditOutput["outcome"] | "not_found" | "too_late";

async function applyEdit(
  tx: Tx,
  { instanceId, id, text, editedAt }: EditMessageParams,
): Promise<EditOutcome> {
  const row = await findOwnMessage(tx, { instanceId, id });
  if (!row || row.deletedAt) return "not_found";
  if (editedAt && row.editedAt && editedAt < row.editedAt) return "unchanged";

  const previousText = getText(row.content);
  if (previousText.trim() === text.trim()) return "unchanged";
  // The label stands for a full request that would stay as it was.
  if (row.contextNote) return "too_late";

  const content = replaceText(row.content, text);

  // Nobody has read it, so there is nothing to keep.
  if (row.needsReply && !row.answeredById) {
    await tx.message.update({
      where: { id },
      // Telegram's edits can arrive out of order, so theirs is remembered.
      data: { content, ...(editedAt && { editedAt }) },
    });
    return "swapped";
  }

  const saveVersion = async (replacedReplyId: string | null) => {
    await tx.messageRevision.create({
      data: { messageId: id, content: toPrismaJson(row.content), replacedReplyId },
    });
    await tx.message.update({
      where: { id },
      data: { content, editedAt: editedAt ?? new Date() },
    });
  };

  const turn = row.turnId
    ? await loadTurn(tx, { instanceId, turnId: row.turnId })
    : null;
  const isOpen = row.needsReply || isUnanswered(row);

  // Put back in the queue by an earlier edit, or stopped. Changing a message
  // that was stopped is as good as sending it again.
  if (isOpen && !turn?.record.didAct) {
    await saveVersion(null);
    await tx.message.update({
      where: { id },
      data: { needsReply: true, runStatus: "complete" },
    });
    return row.needsReply ? "swapped" : "rerun";
  }

  if (turn?.record.isLatest && !turn.record.didAct) {
    await replaceReplies(tx, { instanceId, turn });
    await saveVersion(turn.replyIds.at(-1) ?? null);
    // Also when no reply is left to reopen it from.
    await tx.message.update({ where: { id }, data: { needsReply: true } });
    return "rerun";
  }
  if (!isOpen && !turn?.record.isLatest && !isWithinEditWindow(row.createdAt)) {
    return "too_late";
  }

  if (turn) {
    await withdrawApprovals(tx, {
      instanceId,
      as: "withdrawn",
      target: { replyIds: turn.replyIds },
    });
  }
  await saveVersion(null);
  if (isOpen) {
    await tx.message.update({
      where: { id },
      data: { needsReply: true, runStatus: "complete" },
    });
  }
  // It would go on doing what the old text asked for. The note takes over.
  if (turn?.runningReplyId) {
    await requestStop(tx, { instanceId, replyId: turn.runningReplyId });
  }
  await queueNote(tx, {
    instanceId,
    turnId: row.turnId,
    reason: { type: "edited", messageId: id, previousText },
    guard: "ask",
  });
  return "correction";
}

/**
 * Edits a message for `conversation.edit` and for Telegram. Takes the lock
 * itself. Call `ensureAnswered` after "rerun" and "correction".
 */
export async function editMessage(
  params: EditMessageParams,
): Promise<EditOutput | { outcome: "not_found" | "too_late" }> {
  const { instanceId, id } = params;
  const outcome = await withInstanceLock(instanceId, (tx) =>
    applyEdit(tx, params),
  );
  if (outcome === "not_found" || outcome === "too_late") return { outcome };
  return { outcome, message: await loadOneMessage(instanceId, id) };
}
