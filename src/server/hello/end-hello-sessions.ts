import { jwtVerify } from "jose";
import { z } from "zod";
import { env } from "~/env";
import { db } from "~/server/clients/db";
import { describeError } from "./describe-error";
import { getHelloProvider, HELLO_ISSUER } from "./hello-provider";

const LOGOUT_EVENT = "http://schemas.openid.net/event/backchannel-logout";

const logoutClaims = z.object({
  sub: z.string().min(1),
  iat: z.number(),
  events: z.object({ [LOGOUT_EVENT]: z.object({}).passthrough() }),
  // Only a sign-in token has one, and that must never sign anyone out
  nonce: z.undefined().optional(),
});

/**
 * Signs them out everywhere (OpenID Connect Back-Channel Logout). Only sessions
 * from before hello said so, so that the same token does nothing the second time.
 * False if hello didn't write the token.
 */
export async function endHelloSessions(token: string): Promise<boolean> {
  try {
    const { getKey } = await getHelloProvider();
    const { payload } = await jwtVerify(token, getKey, {
      issuer: HELLO_ISSUER,
      audience: env.HELLO_CLIENT_ID,
      algorithms: ["RS256"],
      typ: "logout+jwt",
      maxTokenAge: "10m",
      clockTolerance: 60,
    });
    const { sub, iat } = logoutClaims.parse(payload);
    await db.session.deleteMany({
      where: {
        user: { accounts: { some: { providerId: "hello", accountId: sub } } },
        createdAt: { lt: new Date((iat + 1) * 1000) },
      },
    });
    return true;
  } catch (error) {
    console.error(`[hello] sign-out refused: ${describeError(error)}`);
    return false;
  }
}
