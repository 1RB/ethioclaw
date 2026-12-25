import { db } from "~/server/clients/db";

/**
 * Whoever used the link reads that inbox, and the other links sent there end.
 * Better Auth signs out every device after this, so it must not throw.
 */
export async function finishPasswordReset(userId: string): Promise<void> {
  try {
    await db.$transaction([
      db.verification.deleteMany({
        where: { value: userId, identifier: { startsWith: "reset-password:" } },
      }),
      db.user.update({ where: { id: userId }, data: { emailVerified: true } }),
    ]);
  } catch (error) {
    console.error(
      `[email] reset not finished: ${error instanceof Error ? error.name : "unknown"}`,
    );
  }
}
