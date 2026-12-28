import { db } from "~/server/clients/db";
import { deleteObject } from "./storage/storage";

/** Takes files away for good. What can't be reached in the bucket is left there. */
export async function deleteFiles(
  instanceId: string,
  fileIds: string[],
): Promise<void> {
  if (fileIds.length === 0) return;
  const where = { instanceId, id: { in: fileIds } };
  const rows = await db.storedFile.findMany({
    where,
    select: { storageKey: true },
  });
  await db.storedFile.deleteMany({ where });
  await deleteObjects(rows.flatMap(({ storageKey }) => storageKey ?? []));
}

const AT_ONCE = 20;

/** For rows that are gone already, such as with their instance. Never throws. */
export async function deleteObjects(keys: string[]): Promise<void> {
  for (let start = 0; start < keys.length; start += AT_ONCE) {
    const results = await Promise.allSettled(
      keys.slice(start, start + AT_ONCE).map(deleteObject),
    );
    for (const result of results) {
      if (result.status === "rejected") {
        console.error("[files] removing a file failed:", result.reason);
      }
    }
  }
}
