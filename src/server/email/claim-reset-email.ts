import { randomUUID } from "node:crypto";
import { db } from "~/server/clients/db";

const MAX_PER_HOUR = 3;
const HOUR_MS = 60 * 60_000;

/**
 * Counts one more email to this person, or returns null if they had enough in
 * the last hour. In the database, since processes on a serverless host share
 * nothing else. Better Auth clears rows that have expired.
 */
export function claimResetEmail(userId: string): Promise<string | null> {
  const identifier = `reset-email:${userId}`;
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR NO KEY UPDATE`;
    const now = Date.now();
    const sent = await tx.verification.count({
      where: { identifier, expiresAt: { gt: new Date(now) } },
    });
    if (sent >= MAX_PER_HOUR) return null;
    const { id } = await tx.verification.create({
      data: {
        id: randomUUID(),
        identifier,
        value: "sent",
        expiresAt: new Date(now + HOUR_MS),
      },
    });
    return id;
  });
}
