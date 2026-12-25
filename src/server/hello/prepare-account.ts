import { APIError } from "better-auth/api";
import type { GenericEndpointContext } from "better-auth";
import { db } from "~/server/clients/db";
import { secureUnprovenAccount } from "./secure-unproven-account";

interface NewAccount {
  userId: string;
  providerId: string;
}

/** Runs before a way to sign in is added to someone. */
export async function prepareAccount<T extends NewAccount>(
  account: T,
  ctx: GenericEndpointContext | null,
) {
  const { userId, providerId } = account;
  if (providerId === "hello") {
    await secureUnprovenAccount(userId);
  } else if (ctx?.path === "/sign-up/email") {
    // hello took over the address between the two halves of this sign-up
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { emailVerified: true },
    });
    if (user?.emailVerified) throw new APIError("UNPROCESSABLE_ENTITY");
  }
  // Only who they are matters. What isn't kept can't leak
  return {
    data: { ...account, accessToken: null, refreshToken: null, idToken: null },
  };
}
