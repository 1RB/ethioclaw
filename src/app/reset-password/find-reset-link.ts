import { db } from "~/server/clients/db";

export interface ResetLink {
  token: string;
  email: string;
}

/** Better Auth's are 24 of these. Postgres refuses some other characters. */
const TOKEN = /^[a-zA-Z0-9]{1,64}$/;

/** Whose link it is, or null if it has expired or was used. It stays usable. */
export async function findResetLink(token: string): Promise<ResetLink | null> {
  if (!TOKEN.test(token)) return null;
  const verification = await db.verification.findFirst({
    where: {
      identifier: `reset-password:${token}`,
      expiresAt: { gt: new Date() },
    },
    select: { value: true },
  });
  if (!verification) return null;
  const user = await db.user.findUnique({
    where: { id: verification.value },
    select: { email: true },
  });
  return user && { token, email: user.email };
}
