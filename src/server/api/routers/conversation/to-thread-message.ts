import type { TurnRecord } from "../trustclaw/agent/conversation/get-turn-records";
import { getRunStatus } from "../trustclaw/agent/run-status";
import {
  storedContent,
  type StoredPart,
} from "../trustclaw/agent/stored-content.schema";
import {
  getEditable,
  getRemoval,
  getRetry,
  isUnanswered,
} from "./get-message-options";
import { getAlreadyDone } from "./get-already-done";
import {
  threadMessage,
  type ThreadMessage,
  type ThreadQuote,
} from "./thread-message";
import type { ThreadMessageRow } from "./thread-message-select";
import { toThreadParts } from "./to-thread-parts";

const MAX_EXCERPT_CHARS = 300;
const threadReaction = threadMessage.shape.reactions.element;

export interface ThreadMessageContext {
  /**
   * Of the message's turn, or of the reply alone if it belongs to none. The
   * message's `record` is its own entry in `replies`. Null for user messages from
   * before turns were recorded.
   */
  turn: TurnRecord | null;
  /** The quoted message, or null if there is none or it is gone. */
  quoted: Pick<ThreadMessageRow, "id" | "role" | "deletedAt"> | null;
}

function getQuote(
  row: Omit<ThreadMessageRow, "content">,
  quoted: ThreadMessageContext["quoted"],
): ThreadQuote | null {
  if (!row.quotedMessageId) return null;
  const isDeleted = quoted?.deletedAt !== null;
  return {
    id: row.quotedMessageId,
    bubbleKey: row.quotedBubbleKey ?? "",
    approvalId: row.quotedApprovalId,
    role: quoted?.role ?? "assistant",
    excerpt: isDeleted
      ? ""
      : Array.from(row.quotedText ?? "").slice(0, MAX_EXCERPT_CHARS).join(""),
    deleted: isDeleted,
  };
}

/** For callers that have the parts already, such as a page without image bytes. */
export function toThreadMessageFromParts(
  row: Omit<ThreadMessageRow, "content">,
  parts: StoredPart[],
  { turn, quoted }: ThreadMessageContext,
): ThreadMessage {
  const isUser = row.role === "user";
  const isDeleted = row.deletedAt !== null;

  return {
    id: row.id,
    role: row.role,
    source: row.source,
    parts: isDeleted ? [] : toThreadParts(row.id, parts),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    // On a user's row, "stopped" is what `unanswered` says.
    runStatus: isUser ? "complete" : getRunStatus(row),
    turnId: row.turnId,
    answeredById: row.answeredById,
    waiting: isUser && row.needsReply && !isDeleted,
    unanswered: isUnanswered(row),
    edited: row.editedAt !== null && !isDeleted,
    editable: getEditable(row, parts, turn),
    retry: getRetry(row, parts, turn),
    removal: getRemoval(row, turn),
    unsent: isDeleted ? { alreadyDone: turn ? getAlreadyDone(turn) : [] } : null,
    quote: isDeleted ? null : getQuote(row, quoted),
    reactions: isDeleted
      ? []
      : row.reactions.flatMap((reaction) => {
          const parsed = threadReaction.safeParse(reaction);
          return parsed.success ? [parsed.data] : [];
        }),
    note: isUser && !isDeleted ? row.contextNote : null,
    record: isUser
      ? null
      : (turn?.replies.find(({ id }) => id === row.id)?.record ?? null),
  };
}

/**
 * A stored row as clients see it. Images become URLs and the outputs of reads
 * are left out. A reply that says it is running but went silent is "stopped".
 */
export function toThreadMessage(
  { content, ...row }: ThreadMessageRow,
  context: ThreadMessageContext,
): ThreadMessage {
  return toThreadMessageFromParts(row, storedContent.parse(content), context);
}
