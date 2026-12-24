import moment from "moment";
import type { ComposioClawInstance } from "~/generated/prisma/client";
import { db } from "~/server/clients/db";
import { continueInterruptedApprovals } from "./continue-interrupted-approvals";
import { purgeUnsentText } from "./purge-unsent-text";

const INTERVAL_MS = 5_000;

/**
 * Notes that a client is open, which `notifyInstance` reads, and does the small
 * chores that are due. At most every 5s, however many tabs are polling.
 */
export async function notePoll({
  id: instanceId,
  lastPolledAt,
}: Pick<ComposioClawInstance, "id" | "lastPolledAt">): Promise<void> {
  const due = moment().subtract(INTERVAL_MS, "ms").toDate();
  if (lastPolledAt && lastPolledAt > due) return;

  const { count } = await db.composioClawInstance.updateMany({
    where: {
      id: instanceId,
      OR: [{ lastPolledAt: null }, { lastPolledAt: { lte: due } }],
    },
    data: { lastPolledAt: new Date() },
  });
  if (count === 0) return;
  await purgeUnsentText(instanceId, moment().subtract(1, "hour").toDate());
  await continueInterruptedApprovals(instanceId);
}
