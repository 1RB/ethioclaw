import type { MessageGuard } from "~/generated/prisma/client";
import type { ReplyRecord } from "../../../conversation/thread-message";
import type { Tx } from "./with-instance-lock";

/** A reply that belongs to no turn, such as a scheduled one, is named by its id. */
export type TurnTarget = { turnId: string } | { replyId: string };

export interface TurnRecord {
  didAct: boolean;
  savedMemory: boolean;
  /** The highest guard of its messages and notes. */
  guard: MessageGuard;
  isFromTelegram: boolean;
  /** Every reply of the turn, oldest first. */
  replies: Array<{ id: string; record: ReplyRecord | null }>;
  /** The newest turn of the conversation. Scheduled runs don't count. */
  isLatest: boolean;
}

/**
 * What turns did, from stored results, in the order of `targets`. The number of
 * queries doesn't grow with the targets: a history page asks for up to 200.
 */
export function getTurnRecords(
  _tx: Tx,
  _params: { instanceId: string; targets: TurnTarget[] },
): Promise<TurnRecord[]> {
  throw new Error("getTurnRecords is not built yet");
}
