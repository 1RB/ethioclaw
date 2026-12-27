import type { StoredPart } from "../stored-content.schema";
import type { UserContentPart } from "../types";
import { appNote, escapeAppNote } from "./app-note";
import { describeFile } from "./describe-file";
import type { ContextRow } from "./load-context-rows";
import type { Approvals } from "./to-history-output";
import { describeRequestState } from "./describe-request-state";

/** The API refuses more once a request has over 20 images. New ones are smaller. */
const MAX_EDGE = 3_000;

export interface UserRowFacts {
  approvals: Approvals;
  /** Messages with a note further down that says what an edit changed. */
  correctedIds: Set<string>;
  /**
   * What the provider's safety check declined. While its text is in there, the
   * check would end the replies after it too.
   */
  leftOutIds: Set<string>;
  /** What is shown of files, by their id. The others are only named. */
  files: Map<string, UserContentPart[]>;
}

function describeQuote(
  row: Pick<ContextRow, "quotedMessageId" | "quotedApprovalId" | "quotedText">,
  { approvals, leftOutIds }: UserRowFacts,
): string | null {
  if (!row.quotedMessageId) return null;
  if (leftOutIds.has(row.quotedMessageId)) {
    return "They are replying to a message that was declined.";
  }
  const approval = row.quotedApprovalId && approvals.get(row.quotedApprovalId);
  if (approval) {
    const { title, status } = describeRequestState(approval);
    return `They are replying to the card "${title}" (approvalId: ${approval.id}). Its state now: ${status}`;
  }
  return row.quotedText
    ? `They are replying to this message: "${row.quotedText}"`
    : "They are replying to a message that was deleted since.";
}

/** One stored user message as the model reads it. */
export function toUserParts(
  row: ContextRow,
  parts: StoredPart[],
  facts: UserRowFacts,
): UserContentPart[] {
  if (row.deletedAt) {
    return [{ type: "text", text: appNote("They unsent this message.") }];
  }

  const quote = describeQuote(row, facts);
  const content = parts.flatMap((part): UserContentPart[] => {
    switch (part.type) {
      case "text":
        return part.text
          ? [{ type: "text", text: escapeAppNote(part.text) }]
          : [];
      case "image":
        return Math.max(part.width ?? 0, part.height ?? 0) > MAX_EDGE
          ? [{ type: "text", text: "[A photo that is too large to look at]" }]
          : [{ type: "image", image: part.image }];
      case "audio":
        return [{ type: "text", text: "[Voice message]" }];
      case "file":
        return (
          facts.files.get(part.fileId) ?? [
            { type: "text", text: describeFile(part) },
          ]
        );
      case "dynamic-tool":
      case "connect_card":
        return [];
    }
  });
  const isCancelled = row.runStatus === "stopped" && !row.needsReply;
  const notes = [
    ...(row.contextNote
      ? [`What this asks for in full:\n${row.contextNote}`]
      : []),
    ...(facts.correctedIds.has(row.id)
      ? [
          "They edited this later. What was done right after it followed the earlier text.",
        ]
      : []),
    ...(isCancelled
      ? [
          "They stopped this before you answered. Don't act on it unless they ask again.",
        ]
      : []),
  ];
  return [
    ...(quote ? [{ type: "text" as const, text: appNote(quote) }] : []),
    ...(content.length > 0
      ? content
      : [{ type: "text" as const, text: "(empty)" }]),
    ...notes.map((note) => ({ type: "text" as const, text: appNote(note) })),
  ];
}
