import { cookies } from "next/headers";
import { JOINED_COOKIE, type Joined } from "~/lib/joined-cookie";
import { disconnectApps } from "~/server/api/routers/toolkits/connected-accounts";
import { signOutOf } from "~/server/browser/signed-in/merge-state";
import { signOutBrowser } from "~/server/browser/signed-in/sign-out-browser";
import { changeState } from "~/server/browser/signed-in/stored-state";
import { db } from "~/server/clients/db";
import { withTimeout } from "~/server/with-timeout";

/** They are waiting to get in. */
const DISCONNECT_LIMIT_MS = 6_000;

/** The browser itself may be on another server, and closes by itself later. */
const BROWSER_LIMIT_MS = 6_000;

/** Null if there was nothing to do, because the email was proven before. */
async function endEverything(userId: string): Promise<string[] | null> {
  return db.$transaction(async (tx) => {
    // Holds back new sessions, so that none slips in behind the ones that end
    const [user] = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM "user"
      WHERE id = ${userId} AND "emailVerified" = false FOR UPDATE
    `;
    if (!user) return null;
    await tx.account.deleteMany({ where: { userId } });
    await tx.session.deleteMany({ where: { userId } });
    await tx.pushSubscription.deleteMany({ where: { instance: { userId } } });
    await tx.ownKey.deleteMany({ where: { userId } });
    await tx.savedLogin.deleteMany({ where: { instance: { userId } } });
    await tx.browserStill.deleteMany({ where: { instance: { userId } } });
    const instances = await tx.composioClawInstance.findMany({
      where: { userId },
      select: { id: true },
    });
    for (const { id } of instances) {
      await changeState(tx, id, (state) => signOutOf(state, null));
    }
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
    return instances.map(({ id }) => id);
  });
}

/**
 * Nobody checks an email here, so whoever made an account may not own its
 * address. hello did check it. Before the two are joined, everything that lets
 * someone else in, or sends anything out without being asked, ends here.
 */
export async function secureUnprovenAccount(userId: string): Promise<void> {
  const instanceIds = await endEverything(userId);
  if (!instanceIds) return;
  const [left] = await Promise.all([
    disconnectApps(userId, { timeoutMs: DISCONNECT_LIMIT_MS }),
    // What is stored is gone already. This is for a browser that is open.
    ...instanceIds.map((id) =>
      withTimeout(
        signOutBrowser(id, null),
        BROWSER_LIMIT_MS,
        "The browser didn't answer",
      ).catch((error) => {
        console.error("[hello] signing the browser out failed:", error);
      }),
    ),
  ]);
  const joined: Joined = left?.length === 0 ? "done" : "apps-left";
  const cookieStore = await cookies();
  cookieStore.set(JOINED_COOKIE, joined, {
    path: "/",
    maxAge: 10 * 60,
    sameSite: "lax",
  });
}
