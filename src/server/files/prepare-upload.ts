import { db } from "~/server/clients/db";
import { checkRoom } from "./check-room";
import { cleanName } from "./clean-name";
import { DATABASE_LIMITS, STORAGE_LIMITS } from "./file-limits";
import { getMediaType } from "./media-type";
import { getStorageUrl } from "./storage/get-storage-url";
import { getStorageKey } from "./storage/storage";

export interface PreparedUpload {
  fileId: string;
  /** Where to PUT it, with `mediaType` as its Content-Type and as large as it was said to be. Null without a bucket. */
  uploadUrl: string | null;
  mediaType: string;
}

/** Makes place for a file that a browser is about to send. */
export async function prepareUpload(
  instanceId: string,
  file: { name: string; mediaType: string; size: number },
): Promise<PreparedUpload> {
  const mediaType = getMediaType(file.name, file.mediaType);
  const fileId = crypto.randomUUID();
  const key = getStorageKey(instanceId, fileId);
  const uploadUrl = await getStorageUrl({
    method: "PUT",
    key,
    mediaType,
    size: file.size,
  });
  await checkRoom(
    instanceId,
    file.size,
    uploadUrl ? STORAGE_LIMITS : DATABASE_LIMITS,
  );
  await db.storedFile.create({
    data: {
      id: fileId,
      instanceId,
      name: cleanName(file.name, mediaType),
      mediaType,
      // Counts at once, so that many uploads together can't get past the limit.
      size: file.size,
      ...(uploadUrl && { storageKey: key }),
    },
  });
  return { fileId, uploadUrl, mediaType };
}
