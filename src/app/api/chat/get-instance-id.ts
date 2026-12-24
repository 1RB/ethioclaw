import { auth } from "~/server/auth";
import { db } from "~/server/clients/db";

/** The instance of whoever is signed in, or null. */
export async function getInstanceId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return null;
  const instance = await db.composioClawInstance.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });
  return instance?.id ?? null;
}
