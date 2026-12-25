import type { ReconstructedMessage } from "../types";
import { appNote } from "./app-note";

const INVALID_ID_CHARS = /[^a-zA-Z0-9_-]/g;

const isBlank = (part: { type: string; text?: string }) =>
  part.type === "text" && !part.text?.trim();

/**
 * Makes stored history fit what the Claude API accepts. Replies of other models
 * have call ids with characters it refuses, and ids that come back in later
 * replies. It also refuses blank texts and a conversation the assistant begins.
 */
export function fitToApi(
  messages: ReconstructedMessage[],
): ReconstructedMessage[] {
  const usedIds = new Set<string>();
  /** The new ids of the calls in the last assistant message, in their order. */
  let callIds = new Map<string, string[]>();

  const makeId = (toolCallId: string) => {
    const base = toolCallId.replace(INVALID_ID_CHARS, "_") || "call";
    let id = base;
    for (let count = 2; usedIds.has(id); count++) id = `${base}_${count}`;
    usedIds.add(id);
    callIds.set(toolCallId, [...(callIds.get(toolCallId) ?? []), id]);
    return id;
  };

  const fitted = messages.map((message): ReconstructedMessage => {
    if (message.role === "tool") {
      return {
        ...message,
        content: message.content.map((part) => ({
          ...part,
          toolCallId: callIds.get(part.toolCallId)?.shift() ?? part.toolCallId,
        })),
      };
    }
    if (typeof message.content === "string") {
      return message.content.trim()
        ? message
        : { ...message, content: "(empty)" };
    }
    if (message.role === "user") {
      const content = message.content.filter((part) => !isBlank(part));
      return {
        ...message,
        content: content.length > 0 ? content : "(empty)",
      };
    }
    callIds = new Map();
    const content = message.content
      .filter((part) => !isBlank(part))
      .map((part) =>
        part.type === "tool-call"
          ? { ...part, toolCallId: makeId(part.toolCallId) }
          : part,
      );
    return { ...message, content: content.length > 0 ? content : "(empty)" };
  });
  return fitted[0]?.role === "assistant"
    ? [
        {
          role: "user",
          content: appNote("What came before this isn't shown."),
        },
        ...fitted,
      ]
    : fitted;
}
