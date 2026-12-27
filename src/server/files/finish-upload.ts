import { db } from "~/server/clients/db";
import { deleteFiles } from "./delete-files";
import { FileError } from "./file-error";
import { fileInfoSelect, toFileInfo, type FileInfo } from "./file-info";
import { DATABASE_LIMITS, STORAGE_LIMITS } from "./file-limits";
import { formatSize } from "./format-size";
import { getImageSize } from "./image-size";
import { getMediaType } from "./media-type";
import { getObjectStart } from "./storage/storage";

/** A photo's size can stand behind a large preview of it. */
const START_BYTES = 512 * 1024;

/**
 * Looks at what arrived, since the browser only said what it would send. Doing it
 * again for the same file changes nothing.
 */
export async function finishUpload(
  instanceId: string,
  fileId: string,
): Promise<FileInfo> {
  const row = await db.storedFile.findFirst({
    where: { id: fileId, instanceId },
    select: { ...fileInfoSelect, status: true, storageKey: true, data: true },
  });
  if (!row) throw new FileError("That upload is gone. Try it again.");
  if (row.status === "ready") return toFileInfo(row);

  const arrived = row.storageKey
    ? await getObjectStart(row.storageKey, START_BYTES)
    : row.data && { size: row.data.length, start: Buffer.from(row.data) };
  const { maxBytes } = row.storageKey ? STORAGE_LIMITS : DATABASE_LIMITS;
  if (!arrived || arrived.size === 0) {
    throw new FileError("The file didn't arrive. Try it again.");
  }
  if (arrived.size > maxBytes) {
    await deleteFiles(instanceId, [fileId]);
    throw new FileError(
      `That file is too large. It can have up to ${formatSize(maxBytes)}.`,
    );
  }
  if (arrived.size !== row.size) {
    await deleteFiles(instanceId, [fileId]);
    throw new FileError("The file didn't arrive whole. Try it again.");
  }
  const mediaType = getMediaType(row.name, row.mediaType, arrived.start);
  const saved = await db.storedFile.update({
    where: { id: fileId },
    data: {
      status: "ready",
      mediaType,
      ...getImageSize(arrived.start, mediaType),
    },
    select: fileInfoSelect,
  });
  return toFileInfo(saved);
}
