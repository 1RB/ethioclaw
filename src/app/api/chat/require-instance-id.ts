import { INSTANCE_HEADER } from "~/server/api/instance-header";
import { auth } from "~/server/auth";
import { db } from "~/server/clients/db";

/** The instance of whoever is signed in, or the answer that refuses the request. */
export async function requireInstanceId(
  request: Request,
): Promise<string | Response> {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return new Response("Unauthorized", { status: 401 });
  const instance = await db.composioClawInstance.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });
  const expectedId = request.headers.get(INSTANCE_HEADER);
  if (expectedId !== null && expectedId !== instance?.id) {
    return new Response("Someone else signed in. Reload to go on.", {
      status: 412,
    });
  }
  return instance?.id ?? new Response("Unauthorized", { status: 401 });
}
