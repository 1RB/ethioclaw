import moment from "moment";
import type { Prisma } from "~/generated/prisma/client";
import { db } from "~/server/clients/db";
import { getStaleCutoff } from "../run-status";
import { deliverReply } from "./deliver-reply";

const MAX_AGE_HOURS = 48;

/**
 * Replies for Telegram that ended without being sent there, because their run
 * was killed or Telegram didn't answer. Old ones are nobody's concern any more.
 */
export function isMissedReply(): Prisma.MessageWhereInput {
  return {
    role: "assistant",
    messageType: "regular",
    source: "telegram",
    turnId: { not: null },
    replacedAt: null,
    telegramDeliveredAt: null,
    createdAt: { gte: moment().subtract(MAX_AGE_HOURS, "hours").toDate() },
    // Whoever ran it had the time to do it.
    heartbeatAt: { lt: getStaleCutoff() },
  };
}

export async function deliverMissedReplies(instanceId: string): Promise<void> {
  try {
    const missed = await db.message.findMany({
      where: { instanceId, ...isMissedReply() },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    for (const { id } of missed)
      await deliverReply({ instanceId, replyId: id });
  } catch (error) {
    console.error("[telegram] looking for missed replies failed:", error);
  }
}
