import type { StoredPart } from "../stored-content.schema";
import type { ReconstructedMessage, UserContentPart } from "../types";
import { appNote } from "./app-note";
import { deepSanitize } from "./build-context";
import type { ContextRow } from "./load-context-rows";
import { toAssistantMessages } from "./to-assistant-messages";
import { toUserParts, type UserRowFacts } from "./to-user-parts";

export interface ParsedRow {
  row: ContextRow;
  parts: StoredPart[];
}

export interface ContextFacts extends UserRowFacts {
  /** What each note says, by its id. Notes without an entry are left out. */
  notes: Map<string, string>;
}

/** Consecutive messages of the user are one turn to the model. */
export function mergeUserMessages(
  messages: ReconstructedMessage[],
): ReconstructedMessage[] {
  const merged: ReconstructedMessage[] = [];
  const toParts = (content: string | UserContentPart[]): UserContentPart[] =>
    typeof content === "string" ? [{ type: "text", text: content }] : content;
  for (const message of messages) {
    const last = merged.at(-1);
    if (message.role === "user" && last?.role === "user") {
      last.content = [...toParts(last.content), ...toParts(message.content)];
    } else merged.push({ ...message });
  }
  return merged;
}

function toMessages(
  { row, parts }: ParsedRow,
  facts: ContextFacts,
): ReconstructedMessage[] {
  if (row.role === "assistant") {
    return toAssistantMessages(row, parts, facts.approvals);
  }
  if (row.messageType === "note") {
    const note = facts.notes.get(row.id);
    return note
      ? [{ role: "user", content: [{ type: "text", text: appNote(note) }] }]
      : [];
  }
  return [{ role: "user", content: toUserParts(row, parts, facts) }];
}

/** Stored rows as the messages of the model. */
export function toModelMessages(
  rows: ParsedRow[],
  facts: ContextFacts,
): ReconstructedMessage[] {
  return deepSanitize(
    mergeUserMessages(rows.flatMap((row) => toMessages(row, facts))),
  );
}
