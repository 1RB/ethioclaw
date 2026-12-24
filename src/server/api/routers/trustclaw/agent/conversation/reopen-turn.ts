import type { Tx } from "./with-instance-lock";

export interface ReopenTurnParams {
  instanceId: string;
  /** The reply to put aside. */
  replyId: string;
  /** "replaced" hides the reply. "superseded" keeps what it showed. */
  as: "replaced" | "superseded";
  /** Messages that must not be answered again, such as one being unsent. */
  exceptIds?: string[];
}

export interface ReopenedTurn {
  turnId: string;
  /** The messages that wait for a reply again. */
  reopenedIds: string[];
  withdrewIds: string[];
}

/**
 * Takes a reply out of play so that its turn is answered again: withdraws its
 * undecided approvals, clears its `runId`, which stops the run from starting
 * another call, and sets `needsReply` on what it had taken. Only for a turn that
 * `didAct` says did nothing. Check that under the same lock, after the reply row
 * was locked and its approvals withdrawn.
 */
export function reopenTurn(
  _tx: Tx,
  _params: ReopenTurnParams,
): Promise<ReopenedTurn> {
  throw new Error("reopenTurn is not built yet");
}
