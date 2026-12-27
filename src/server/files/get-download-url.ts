import { db } from "~/server/clients/db";
import { getDisposition } from "./get-disposition";
import { isSafeInline } from "./is-safe-inline";
import { getStorageUrl } from "./storage/get-storage-url";

interface DownloadOptions {
  /** Save it, even if a browser could show it. */
  isDownload?: boolean;
}

/**
 * An address in the bucket that works for some minutes. "database" if the file is
 * there, and null if there is no such file.
 */
export async function getDownloadUrl(
  instanceId: string,
  fileId: string,
  { isDownload = false }: DownloadOptions = {},
): Promise<{ url: string } | "database" | null> {
  const file = await db.storedFile.findFirst({
    where: { id: fileId, instanceId, status: "ready" },
    select: { name: true, mediaType: true, storageKey: true },
  });
  if (!file) return null;
  if (!file.storageKey) return "database";
  const isInline = !isDownload && isSafeInline(file.mediaType);
  const url = await getStorageUrl({
    method: "GET",
    key: file.storageKey,
    serve: {
      mediaType: file.mediaType,
      disposition: getDisposition(
        isInline ? "inline" : "attachment",
        file.name,
      ),
    },
  });
  return url === null ? null : { url };
}
