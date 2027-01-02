import type { OwnKeyProblem } from "~/server/api/routers/trustclaw/ai-limit/ai-usage.schema";
import { db } from "~/server/clients/db";
import { seal, unseal } from "~/server/saved-logins/seal";

const ENDING_LENGTH = 4;

/** Of its own, so that it can't be taken for a password or for someone else's. */
const getOwner = (userId: string) => `own-key:${userId}`;

export interface StoredKey {
  userId: string;
  /** Null if it can't be opened, such as after BETTER_AUTH_SECRET changed. */
  key: string | null;
  sealed: string;
}

/**
 * Checking a key takes a while, and meanwhile the account can go to its real owner or
 * the assistant be deleted. Both lock the user's row, so nothing is stored after them.
 * False if it came too late.
 */
export function storeKey(
  { userId, sessionId }: { userId: string; sessionId: string },
  key: string,
): Promise<boolean> {
  const data = {
    sealed: seal(key, getOwner(userId)),
    ending: key.slice(-ENDING_LENGTH),
    problem: null,
  };
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM "user" WHERE id = ${userId} FOR UPDATE`;
    const [session, instance] = [
      await tx.session.count({ where: { id: sessionId, userId } }),
      await tx.composioClawInstance.count({ where: { userId } }),
    ];
    if (session === 0 || instance === 0) return false;
    await tx.ownKey.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
    return true;
  });
}

/** Says how a key stands, unless another one took its place meanwhile. */
export async function setKeyProblem(
  { userId, sealed }: Pick<StoredKey, "userId" | "sealed">,
  problem: OwnKeyProblem | null,
): Promise<void> {
  await db.ownKey.updateMany({ where: { userId, sealed }, data: { problem } });
}

export async function loadKey(userId: string): Promise<StoredKey | null> {
  const row = await db.ownKey.findUnique({
    where: { userId },
    select: { sealed: true },
  });
  return (
    row && {
      userId,
      key: unseal(row.sealed, getOwner(userId)),
      sealed: row.sealed,
    }
  );
}
