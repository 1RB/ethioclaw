import type { Prisma } from "~/generated/prisma/client";
import { isMissedReply } from "~/server/api/routers/trustclaw/agent/telegram/deliver-missed-replies";
import { getStaleCutoff } from "~/server/api/routers/trustclaw/agent/run-status";
import { db } from "~/server/clients/db";

const MAX_INSTANCES = 100;

/**
 * Instances that need a run although none is alive: something waits, a run was
 * killed, or a reply never got to Telegram. Someone without the app open has
 * nothing else that would start one.
 */
export async function findUnanswered(): Promise<string[]> {
  const cutoff = getStaleCutoff();
  const isOrphaned: Prisma.ComposioClawInstanceWhereInput = {
    OR: [{ activeRunId: null }, { activeRunHeartbeatAt: { lt: cutoff } }],
  };
  const instances = await db.composioClawInstance.findMany({
    where: {
      AND: [
        isOrphaned,
        {
          OR: [
            {
              messages: {
                some: { role: "user", needsReply: true, deletedAt: null },
              },
            },
            {
              reactions: {
                some: { actor: "user", effectAfter: { lt: cutoff } },
              },
            },
            { messages: { some: isMissedReply() } },
          ],
        },
      ],
    },
    take: MAX_INSTANCES,
    select: { id: true },
  });
  return instances.map(({ id }) => id);
}
