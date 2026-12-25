import { jwtVerify } from "jose";
import { z } from "zod";
import { env } from "~/env";
import { db } from "~/server/clients/db";
import { describeError } from "./describe-error";
import {
  fetchHelloUserinfo,
  getHelloProvider,
  HELLO_ISSUER,
} from "./hello-provider";

const userinfoSchema = z.object({
  sub: z.string().min(1),
  email: z.string().email().toLowerCase().optional(),
  email_verified: z.boolean().optional(),
  name: z.string().optional(),
  preferred_username: z.string().optional(),
});

interface HelloTokens {
  idToken?: string;
  accessToken?: string;
}

/**
 * Who signed in with hello. Null if that can't be told for sure. An email that
 * hello didn't check opens nothing new: it is left out, and Better Auth refuses.
 */
export async function getHelloUser({ idToken, accessToken }: HelloTokens) {
  if (!idToken || !accessToken) return null;
  try {
    const { getKey } = await getHelloProvider();
    const { payload } = await jwtVerify(idToken, getKey, {
      issuer: HELLO_ISSUER,
      audience: env.HELLO_CLIENT_ID,
      algorithms: ["RS256"],
      requiredClaims: ["sub", "exp"],
      clockTolerance: 60,
    });
    const info = userinfoSchema.parse(await fetchHelloUserinfo(accessToken));
    if (info.sub !== payload.sub) throw new Error("another person's userinfo");

    const { sub: id } = info;
    const emailVerified = info.email_verified === true;
    const isKnown = await db.account.findFirst({
      where: { providerId: "hello", accountId: id },
      select: { id: true },
    });
    const email = emailVerified || isKnown ? info.email : undefined;
    // Better Auth refuses an empty name
    const name = [
      info.name?.trim(),
      info.preferred_username,
      email?.split("@")[0],
    ].find(Boolean);
    return { id, email, emailVerified, name };
  } catch (error) {
    console.error(`[hello] sign-in refused: ${describeError(error)}`);
    return null;
  }
}
