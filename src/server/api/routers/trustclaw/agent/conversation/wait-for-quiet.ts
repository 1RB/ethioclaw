import moment from "moment";
import { db } from "~/server/clients/db";
import { COMPOSING_LIMIT_MS } from "./turn-control";

/** Guesses, to be tuned on real use. */
const QUIET_MS = 700;
const QUIET_LIMIT_MS = 2_500;
const POLL_MS = 150;

/**
 * Waits until the user seems to be done: nothing sent for a moment and nothing
 * being typed. Several messages in a row then get one answer. Notes, and
 * messages that were stopped meanwhile, aren't waited for.
 */
export async function waitForQuiet(instanceId: string): Promise<void> {
  const limit = moment().add(QUIET_LIMIT_MS, "ms");
  for (;;) {
    const [newest, instance] = await Promise.all([
      db.message.findFirst({
        where: {
          instanceId,
          role: "user",
          messageType: "regular",
          needsReply: true,
        },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      }),
      db.composioClawInstance.findUnique({
        where: { id: instanceId },
        select: { composingUntil: true },
      }),
    ]);
    if (!newest) return;

    const now = moment();
    const sinceSent = now.diff(newest.createdAt);
    const isComposing =
      moment(instance?.composingUntil ?? 0).isAfter(now) &&
      sinceSent < COMPOSING_LIMIT_MS;
    const isBurst = sinceSent < QUIET_MS && now.isBefore(limit);
    if (!isComposing && !isBurst) return;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
}
