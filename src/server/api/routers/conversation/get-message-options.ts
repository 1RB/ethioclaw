import moment from "moment";
import type { TurnRecord } from "../trustclaw/agent/conversation/get-turn-records";
import { getRunStatus } from "../trustclaw/agent/run-status";
import type { StoredPart } from "../trustclaw/agent/stored-content.schema";
import { EDIT_WINDOW_MS, type ThreadMessage } from "./thread-message";
import type { ThreadMessageRow } from "./thread-message-select";

type OptionsRow = Omit<ThreadMessageRow, "content">;

/** Stopped, unsent or restored before a reply answered it, and not waiting. */
export function isUnanswered(
  row: Pick<ThreadMessageRow, "role" | "runStatus" | "needsReply" | "deletedAt">,
): boolean {
  return (
    row.role === "user" &&
    row.runStatus === "stopped" &&
    !row.needsReply &&
    !row.deletedAt
  );
}

export function isWithinEditWindow(createdAt: Date): boolean {
  return moment().diff(createdAt) < EDIT_WINDOW_MS;
}

export function getEditable(
  row: OptionsRow,
  parts: StoredPart[],
  turn: TurnRecord | null,
): ThreadMessage["editable"] {
  // A short label stands for a request that the user didn't write.
  if (row.role !== "user" || row.deletedAt || row.contextNote) return "never";
  if (!parts.some((part) => part.type === "text" && part.text)) return "never";
  if (row.needsReply || isUnanswered(row) || (row.turnId && turn?.isLatest)) {
    return "always";
  }
  return isWithinEditWindow(row.createdAt) ? "recent" : "never";
}

export function getRemoval(
  row: OptionsRow,
  turn: TurnRecord | null,
): ThreadMessage["removal"] {
  if (row.role !== "user" || row.deletedAt) return null;
  return row.needsReply || isUnanswered(row) || turn?.isLatest
    ? "unsend"
    : "delete";
}

/**
 * Only the newest reply of the newest turn can be tried again. Whatever came
 * after an older one may have done the same thing already.
 */
export function getRetry(
  row: OptionsRow,
  parts: StoredPart[],
  turn: TurnRecord | null,
): ThreadMessage["retry"] {
  if (row.role !== "assistant" || row.source === "cron") return null;
  if (row.replacedAt || !turn?.isLatest) return null;
  if (turn.replies.at(-1)?.id !== row.id) return null;

  const status = getRunStatus(row);
  const isEmpty = status === "complete" && parts.length === 0;
  if (status !== "stopped" && status !== "failed" && !isEmpty) return null;
  // Without a turn there is nothing that could be opened again.
  return turn.didAct || !row.turnId ? "continue" : "rerun";
}
