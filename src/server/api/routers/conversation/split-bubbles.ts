import type { ThreadPart } from "./thread-message";

export interface Bubble {
  /** "<segment>.<bubble>", as in `bubbleKey`. */
  key: string;
  /** Position in `parts` of the first text part it came from. */
  partIndex: number;
  /** "wide" holds a heading, table, code block, quote or rule and what follows. */
  kind: "text" | "wide";
  text: string;
}

/**
 * Splits the text of a reply into the bubbles it is shown as. Neighbouring text
 * parts are one segment, and any tool call between them starts the next. Both
 * the client and the server use it, so a key means the same bubble everywhere.
 * While text is growing, only the last bubble changes.
 */
export function splitBubbles(_parts: ThreadPart[]): Bubble[] {
  throw new Error("splitBubbles is not built yet");
}
