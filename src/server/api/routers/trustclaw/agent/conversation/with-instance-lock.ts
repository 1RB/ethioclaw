import { TRPCError } from "@trpc/server";
import type { ComposioClawInstance, Prisma } from "~/generated/prisma/client";
import { db } from "~/server/clients/db";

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

/** How long a caller waits for a free connection, then for the lock and its work. */
const MAX_WAIT_MS = 15_000;
const TIMEOUT_MS = 20_000;

/**
 * Runs `work` in one transaction that first locks the instance row (SELECT …
 * FOR UPDATE). Everything that adds a message, takes one, or changes what one
 * means goes through here, so two of them never interleave. No network calls
 * inside: whoever sends a message meanwhile is waiting. Throws NOT_FOUND if the
 * instance is gone.
 */
export function withInstanceLock<T>(
  instanceId: string,
  work: (tx: Tx, instance: LockedInstance) => Promise<T>,
): Promise<T> {
  return db.$transaction(
    async (tx) => {
      await tx.$queryRaw`
        SELECT id FROM composio_claw_instance WHERE id = ${instanceId} FOR UPDATE
      `;
      // Read after the lock was granted, so it shows what the last holder wrote.
      const instance = await tx.composioClawInstance.findUnique({
        where: { id: instanceId },
        select: {
          id: true,
          userId: true,
          approvalMode: true,
          activeRunId: true,
          activeRunHeartbeatAt: true,
          stopRequestedReplyId: true,
          composingUntil: true,
          lastCompactionAt: true,
        },
      });
      if (!instance) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "EthioClaw instance not found",
        });
      }
      return work(tx, instance);
    },
    { maxWait: MAX_WAIT_MS, timeout: TIMEOUT_MS },
  );
}
