import { db } from "~/server/clients/db";
import { FileError } from "./file-error";
import { fileInfoSelect, toFileInfo, type FileInfo } from "./file-info";
import { getObject } from "./storage/storage";

export interface ReadFile extends FileInfo {
  bytes: Buffer;
}

const GONE = "There is no such file, or it was deleted.";

/** A file of this instance with its bytes. Throws a FileError if it is gone. */
export async function readFile(
  instanceId: string,
  fileId: string,
): Promise<ReadFile> {
  const row = await db.storedFile.findFirst({
    where: { id: fileId, instanceId, status: "ready" },
    select: { ...fileInfoSelect, storageKey: true, data: true },
  });
  if (!row) throw new FileError(GONE);
  const bytes = row.storageKey
    ? await getObject(row.storageKey, row.size)
    : row.data;
  if (!bytes) throw new FileError(GONE);
  return { ...toFileInfo(row), bytes: Buffer.from(bytes) };
}
