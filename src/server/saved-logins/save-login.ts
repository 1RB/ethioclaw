import { db } from "~/server/clients/db";
import { seal } from "./seal";

interface SaveLoginParams {
  instanceId: string;
  /** Such as "https://example.com" */
  origin: string;
  username: string;
  password: string;
}

export async function saveLogin({
  instanceId,
  origin,
  username,
  password,
}: SaveLoginParams): Promise<void> {
  const sealed = seal(password, `${instanceId} ${origin}`);
  await db.savedLogin.upsert({
    where: { instanceId_origin: { instanceId, origin } },
    create: { instanceId, origin, username, password: sealed },
    // A page that asks for the password alone doesn't say whose it is.
    update: {
      password: sealed,
      isRejected: false,
      madeAt: null,
      previous: null,
      ...(username && { username }),
    },
  });
}
