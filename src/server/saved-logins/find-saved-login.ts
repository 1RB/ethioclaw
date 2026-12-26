import { db } from "~/server/clients/db";
import { unseal } from "./seal";

export interface SavedLoginValue {
  username: string;
  password: string;
}

/** What they saved for exactly this site. Its password never goes to a model. */
export async function findSavedLogin(
  instanceId: string,
  origin: string,
): Promise<SavedLoginValue | null> {
  const row = await db.savedLogin.findUnique({
    where: { instanceId_origin: { instanceId, origin } },
    select: { username: true, password: true, isRejected: true },
  });
  if (!row || row.isRejected) return null;
  const password = unseal(row.password, `${instanceId} ${origin}`);
  return password ? { username: row.username, password } : null;
}
