import { cookies } from "next/headers";
import { JOINED_COOKIE, type Joined } from "~/lib/joined-cookie";
import { disconnectApps } from "~/server/api/routers/toolkits/connected-accounts";
import { db } from "~/server/clients/db";

/** They are waiting to get in. */
const DISCONNECT_LIMIT_MS = 6_000;

/** False if there was nothing to do, because the email was proven before. */
async function endEverything(userId: string): Promise<boolean> {
  return db.$transaction(async (tx) => {
    // Holds back new sessions, so that none slips in behind the ones that end
    const [user] = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM "user"
      WHERE id = ${userId} AND "emailVerified" = false FOR UPDATE
    `;
    if (!user) return false;
    await tx.account.deleteMany({ where: { userId } });
    await tx.session.deleteMany({ where: { userId } });
    await tx.pushSubscription.deleteMany({ where: { instance: { userId } } });
    await tx.savedLogin.deleteMany({ where: { instance: { userId } } });
    await tx.cronJob.updateMany({
      where: { instance: { userId } },
      data: { enabled: false },
    });
    await tx.composioClawInstance.updateMany({
      where: { userId },
      data: {
        approvalMode: "ask",
        telegramChatId: null,
        telegramLinkToken: null,
        telegramLinkTokenExpiresAt: null,
        // A reply that still runs would go on to whoever asked for it
        activeRunId: null,
        activeRunHeartbeatAt: null,
      },
    });
    await tx.user.update({
      where: { id: userId },
      data: { emailVerified: true },
    });
    return true;
  });
}

/**
 * Nobody checks an email here, so whoever made an account may not own its
 * address. hello did check it. Before the two are joined, everything that lets
 * someone else in, or sends anything out without being asked, ends here.
 */
export async function secureUnprovenAccount(userId: string): Promise<void> {
  if (!(await endEverything(userId))) return;
  const left = await disconnectApps(userId, { timeoutMs: DISCONNECT_LIMIT_MS });
  const joined: Joined = left?.length === 0 ? "done" : "apps-left";
  const cookieStore = await cookies();
  cookieStore.set(JOINED_COOKIE, joined, {
    path: "/",
    maxAge: 10 * 60,
    sameSite: "lax",
  });
}
