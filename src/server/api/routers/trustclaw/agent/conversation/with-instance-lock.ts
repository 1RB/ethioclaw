import type { ComposioClawInstance, Prisma } from "~/generated/prisma/client";

export type Tx = Prisma.TransactionClient;

export type LockedInstance = Pick<
  ComposioClawInstance,
  | "id"
  | "userId"
  | "approvalMode"
  | "activeRunId"
  | "activeRunHeartbeatAt"
  | "stopRequestedReplyId"
  | "composingUntil"
  | "lastCompactionAt"
>;

/**
 * Runs `work` in one transaction that first locks the instance row (SELECT …
 * FOR UPDATE). Everything that adds a message, takes one, or changes what one
 * means goes through here, so two of them never interleave. No network calls
 * inside: whoever sends a message meanwhile is waiting. Throws NOT_FOUND if the
 * instance is gone.
 */
export function withInstanceLock<T>(
  _instanceId: string,
  _work: (tx: Tx, instance: LockedInstance) => Promise<T>,
): Promise<T> {
  throw new Error("withInstanceLock is not built yet");
}
