import type { GenericEndpointContext } from "better-auth";
import { APIError } from "better-auth/api";
import { z } from "zod";
import { db } from "~/server/clients/db";

/** No sign-in takes this long. */
const RECENT_MS = 5 * 60_000;

const signInBody = z.object({ password: z.string() });

/**
 * A sign-in that read the old password just before a reset would leave a session
 * behind that the reset didn't see. So it looks again once the session exists.
 */
export async function endOutdatedSession(
  session: { id: string; userId: string },
  ctx: GenericEndpointContext | null,
): Promise<void> {
  const { path = "" } = ctx ?? {};
  if (!ctx || !/^\/sign-(in|up)\//.test(path)) return;
  const body = signInBody.safeParse(ctx.body);
  if (!body.success) return;
  const account = await db.account.findFirst({
    where: { userId: session.userId, providerId: "credential" },
    select: { password: true, updatedAt: true },
  });
  if (account?.password) {
    // It was only just made
    if (path.startsWith("/sign-up/")) return;
    if (Date.now() - account.updatedAt.getTime() > RECENT_MS) return;
    const isCurrent = await ctx.context.password.verify({
      hash: account.password,
      password: body.data.password,
    });
    if (isCurrent) return;
  }
  // Without one, a sign-in with hello has just ended it
  await db.session.deleteMany({ where: { id: session.id } });
  throw new APIError("UNAUTHORIZED", { message: "Invalid email or password" });
}
