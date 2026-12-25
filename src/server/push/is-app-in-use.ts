import { db } from "~/server/clients/db";

/** An open client asks for changes at least every 8s. */
const IN_USE_MS = 15_000;

async function getMsLeft(instanceId: string): Promise<number> {
  const instance = await db.composioClawInstance.findUnique({
    where: { id: instanceId },
    select: { lastPolledAt: true },
  });
  if (!instance?.lastPolledAt) return 0;
  return IN_USE_MS - (Date.now() - instance.lastPolledAt.getTime());
}

/**
 * Whether someone is looking at the app. A client that asked a moment ago may
 * have been closed since, as after sending something and locking the phone, so
 * this waits up to 15s to see if it asks again.
 */
export async function isAppInUse(instanceId: string): Promise<boolean> {
  const left = await getMsLeft(instanceId);
  if (left <= 0) return false;
  await new Promise((resolve) =>
    setTimeout(resolve, Math.min(left, IN_USE_MS)),
  );
  return (await getMsLeft(instanceId)) > 0;
}
