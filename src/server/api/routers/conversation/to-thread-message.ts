import type { TurnRecord } from "../trustclaw/agent/conversation/get-turn-records";
import type { ThreadMessage } from "./thread-message";
import type { ThreadMessageRow } from "./thread-message-select";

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

/**
 * A stored row as clients see it. Images become URLs and the outputs of reads
 * are left out. A reply that says it is running but went silent is "stopped".
 */
export function toThreadMessage(
  _row: ThreadMessageRow,
  _context: ThreadMessageContext,
): ThreadMessage {
  throw new Error("toThreadMessage is not built yet");
}
