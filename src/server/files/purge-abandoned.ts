import moment from "moment";
import { db } from "~/server/clients/db";
import { deleteFiles } from "./delete-files";

const UPLOAD_DAYS = 1;
/** A draft with a file in it may wait for a while. */
const DRAFT_DAYS = 30;
const AT_ONCE = 200;

/** Removes uploads that never finished, or that no message was sent with. */
export async function purgeAbandoned(): Promise<void> {
  const rows = await db.storedFile.findMany({
    where: {
      isAttached: false,
      OR: [
        {
          status: "pending",
          createdAt: { lt: moment().subtract(UPLOAD_DAYS, "days").toDate() },
        },
        { createdAt: { lt: moment().subtract(DRAFT_DAYS, "days").toDate() } },
      ],
    },
    select: { id: true, instanceId: true },
    take: AT_ONCE,
  });
  const byInstance = new Map<string, string[]>();
  for (const { id, instanceId } of rows) {
    byInstance.set(instanceId, [...(byInstance.get(instanceId) ?? []), id]);
  }
  for (const [instanceId, ids] of byInstance) {
    await deleteFiles(instanceId, ids);
  }
}
