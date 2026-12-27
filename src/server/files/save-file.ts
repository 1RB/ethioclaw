import type { FileOrigin } from "~/generated/prisma/client";
import { db } from "~/server/clients/db";
import { checkRoom } from "./check-room";
import { cleanName } from "./clean-name";
import { FileError } from "./file-error";
import { fileInfoSelect, toFileInfo, type FileInfo } from "./file-info";
import { DATABASE_LIMITS, STORAGE_LIMITS } from "./file-limits";
import { getImageSize } from "./image-size";
import { getMediaType } from "./media-type";
import { deleteObject, getStorageKey, putObject } from "./storage/storage";

export interface NewFile {
  name: string;
  /** Checked against its first bytes. */
  mediaType?: string;
  bytes: Uint8Array;
  origin: FileOrigin;
  isDrawn?: boolean;
  /** False for what a message still has to take. Left alone, it is removed. */
  isAttached?: boolean;
}

/**
 * Keeps a file, in the bucket or without one in the database. Throws a FileError
 * if it is empty, too large, or there is no room left.
 */
export async function saveFile(
  instanceId: string,
  {
    name,
    mediaType: claimed,
    bytes,
    origin,
    isDrawn = false,
    isAttached = true,
  }: NewFile,
): Promise<FileInfo> {
  const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const mediaType = getMediaType(name, claimed, buffer);
  const id = crypto.randomUUID();
  const key = getStorageKey(instanceId, id);
  // Asked before the bucket, which only takes a file once it is known to fit.
  await checkRoom(instanceId, buffer.length, STORAGE_LIMITS);
  const isInStorage = await putObject(key, buffer, mediaType);
  try {
    if (!isInStorage) {
      await checkRoom(instanceId, buffer.length, DATABASE_LIMITS);
    }
    const row = await db.storedFile.create({
      data: {
        id,
        instanceId,
        name: cleanName(name, mediaType),
        mediaType,
        size: buffer.length,
        ...getImageSize(buffer, mediaType),
        ...(isInStorage
          ? { storageKey: key }
          : { data: new Uint8Array(buffer) }),
        status: "ready",
        origin,
        isAttached,
        isDrawn,
      },
      select: fileInfoSelect,
    });
    return toFileInfo(row);
  } catch (error) {
    if (isInStorage) {
      await deleteObject(key).catch((reason) =>
        console.error("[files] removing a file failed:", reason),
      );
    }
    if (error instanceof FileError) throw error;
    throw new Error("Saving the file failed", { cause: error });
  }
}
