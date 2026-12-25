import type { StoredPart } from "../stored-content.schema";
import type { ReconstructedMessage, UserContentPart } from "../types";
import { WELCOME_ID_PREFIX } from "../../welcome-id";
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
    const messages = toAssistantMessages(row, parts, facts.approvals);
    // Its example would read as something they said. And some models refuse a
    // conversation that the assistant begins.
    return row.id.startsWith(WELCOME_ID_PREFIX)
      ? [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: appNote(
                  "The app greeted them first. The example in it isn't theirs:",
                ),
              },
            ],
          },
          ...messages,
        ]
      : messages;
  }
  if (facts.leftOutIds.has(row.id)) {
    const text = appNote("A message here was declined and is left out.");
    return [{ role: "user", content: [{ type: "text", text }] }];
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
