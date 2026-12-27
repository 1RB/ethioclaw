import { db } from "~/server/clients/db";
import { FileError } from "./file-error";
import { DATABASE_LIMITS } from "./file-limits";
import { formatSize } from "./format-size";

/** Takes the bytes of a prepared upload when there is no bucket. */
export async function storeUpload(
  instanceId: string,
  fileId: string,
  bytes: Uint8Array<ArrayBuffer>,
): Promise<void> {
  const { maxBytes } = DATABASE_LIMITS;
  if (bytes.length === 0) throw new FileError("That file is empty.");
  if (bytes.length > maxBytes) {
    throw new FileError(`It can have up to ${formatSize(maxBytes)}.`);
  }
  const { count } = await db.storedFile.updateMany({
    where: { id: fileId, instanceId, status: "pending", storageKey: null },
    data: { data: bytes, size: bytes.length },
  });
  if (count === 0) throw new FileError("That upload isn't open any more.");
}
