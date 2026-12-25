import {
  getTurnRecords,
  type TurnRecord,
} from "../trustclaw/agent/conversation/get-turn-records";
import type { Tx } from "../trustclaw/agent/conversation/with-instance-lock";
import { getRunStatus } from "../trustclaw/agent/run-status";

export interface LoadedTurn {
  turnId: string;
  record: TurnRecord;
  /** Its replies that are still in place, oldest first. */
  replyIds: string[];
  /** The one that is being written right now, or null. */
  runningReplyId: string | null;
}

/** A turn and the replies it has. Call it under the lock to act on the answer. */
export async function loadTurn(
  tx: Tx,
  { instanceId, turnId }: { instanceId: string; turnId: string },
): Promise<LoadedTurn> {
  const replies = await tx.message.findMany({
    where: {
      instanceId,
      turnId,
      role: "assistant",
      messageType: "regular",
      replacedAt: null,
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, runStatus: true, heartbeatAt: true },
  });
  const [record] = await getTurnRecords(tx, {
    instanceId,
    targets: [{ turnId }],
  });
  if (!record) throw new Error(`No record of turn ${turnId}`);
  return {
    turnId,
    record,
    replyIds: replies.map(({ id }) => id),
    runningReplyId:
      [...replies].reverse().find((reply) => getRunStatus(reply) === "running")
        ?.id ?? null,
  };
}
