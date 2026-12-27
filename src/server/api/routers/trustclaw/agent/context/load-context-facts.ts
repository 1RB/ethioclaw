import { db } from "~/server/clients/db";
import {
  getTurnRecords,
  type TurnTarget,
} from "../conversation/get-turn-records";
import {
  parseNoteReason,
  type NoteReason,
} from "../conversation/note-reason.schema";
import { storedContent } from "../stored-content.schema";
import type { FileViews } from "./load-file-views";
import { describeNote } from "./describe-note";
import { describeRequestState } from "./describe-request-state";
import { getBubbleText } from "./get-bubble-text";
import { getHeldIds } from "./to-history-output";
import type { ContextFacts, ParsedRow } from "./to-model-messages";

const approvalSelect = {
  id: true,
  messageId: true,
  title: true,
  slugs: true,
  status: true,
  error: true,
  resultNote: true,
  expiresAt: true,
  decidedAt: true,
} as const;

/** The message or reply that a note is about. */
function getSubjectId(reason: NoteReason): string | null {
  switch (reason.type) {
    case "approvals_decided":
    case "keep_going":
    case "app_connected":
      return reason.replyId;
    case "approval_decided":
      return null;
    default:
      return reason.messageId;
  }
}

/**
 * Reads what the rows refer to as it is now: how requests ended and what was
 * done. Nothing of it was stored with them, since it could have changed since.
 */
export async function loadContextFacts(
  instanceId: string,
  rows: ParsedRow[],
  openIds: Set<string>,
  files: FileViews,
): Promise<ContextFacts> {
  const declinedIds = new Set(
    rows.flatMap(({ row, parts }) =>
      parts.some((part) => part.type === "text" && part.isDeclined)
        ? [row.id]
        : [],
    ),
  );
  const leftOutIds = new Set(
    rows.flatMap(({ row }) =>
      declinedIds.has(row.answeredById ?? "") && !openIds.has(row.id)
        ? [row.id]
        : [],
    ),
  );
  const notes = rows.flatMap(({ row }) => {
    const reason =
      row.messageType === "note" ? parseNoteReason(row.contextNote) : null;
    return reason ? [{ row, reason }] : [];
  });
  const subjectIds = notes.flatMap(({ reason }) => getSubjectId(reason) ?? []);
  const approvalIds = [
    ...rows.flatMap(({ row }) => row.quotedApprovalId ?? []),
    ...rows.flatMap(({ parts }) =>
      parts.flatMap((part) =>
        part.type === "dynamic-tool" ? getHeldIds(part) : [],
      ),
    ),
    ...notes.flatMap(({ reason }) =>
      reason.type === "approval_decided" ? [reason.approvalId] : [],
    ),
  ];

  const [approvals, subjects] = await Promise.all([
    db.approval.findMany({
      where: {
        instanceId,
        OR: [{ id: { in: approvalIds } }, { messageId: { in: subjectIds } }],
      },
      orderBy: { createdAt: "asc" },
      select: approvalSelect,
    }),
    db.message.findMany({
      where: { instanceId, id: { in: subjectIds } },
      select: { id: true, turnId: true, content: true, deletedAt: true },
    }),
  ]);

  const targets = new Map<string, TurnTarget>(
    subjects.map(({ id, turnId }) => [
      id,
      turnId ? { turnId } : { replyId: id },
    ]),
  );
  const records = await getTurnRecords(db, {
    instanceId,
    targets: [...targets.values()],
  });
  const turns = new Map([...targets.keys()].map((id, i) => [id, records[i]]));
  const replies = new Map(
    (
      await db.message.findMany({
        where: {
          instanceId,
          id: {
            in: records.flatMap((turn) => turn.replies.map(({ id }) => id)),
          },
        },
        select: { id: true, createdAt: true },
      })
    ).map(({ id, createdAt }) => [id, createdAt]),
  );

  const describe = (reason: NoteReason, createdAt: Date, isOpen: boolean) => {
    const subject = subjects.find(({ id }) => id === getSubjectId(reason));
    const requests = approvals.filter((approval) =>
      reason.type === "approval_decided"
        ? approval.id === reason.approvalId
        : approval.messageId === subject?.id,
    );
    return describeNote(reason, {
      // What was done after the note isn't what it was about.
      records: (subject ? (turns.get(subject.id)?.replies ?? []) : []).flatMap(
        ({ id, record }) =>
          record && (replies.get(id) ?? createdAt) < createdAt ? [record] : [],
      ),
      currentText:
        !subject || subject.deletedAt
          ? null
          : getBubbleText(
              storedContent.parse(subject.content),
              reason.type === "reaction" ? reason.bubbleKey : "",
            ),
      requests: requests.map(describeRequestState),
      isOpen,
      isLeftOut: leftOutIds.has(getSubjectId(reason) ?? ""),
    });
  };

  return {
    approvals: new Map(approvals.map((approval) => [approval.id, approval])),
    leftOutIds,
    files,
    correctedIds: new Set(
      notes.flatMap(({ reason }) =>
        reason.type === "edited" ? [reason.messageId] : [],
      ),
    ),
    notes: new Map(
      notes.map(({ row, reason }) => [
        row.id,
        describe(reason, row.createdAt, openIds.has(row.id)),
      ]),
    ),
  };
}
