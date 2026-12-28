import { db } from "~/server/clients/db";
import { FileError } from "./file-error";
import type { FileLimits } from "./file-limits";
import { formatSize } from "./format-size";

/** Throws if a file of this size can't be kept. */
export async function checkRoom(
  instanceId: string,
  size: number,
  { maxBytes, totalBytes }: FileLimits,
): Promise<void> {
  if (size <= 0) throw new FileError("That file is empty.");
  if (size > maxBytes) {
    throw new FileError(
      `That file has ${formatSize(size)}. It can have up to ${formatSize(maxBytes)}.`,
    );
  }
  const { _sum } = await db.storedFile.aggregate({
    where: { instanceId },
    _sum: { size: true },
  });
  if ((_sum.size ?? 0) + size > totalBytes) {
    throw new FileError(
      `There is no room for it: all files together can have ${formatSize(totalBytes)}.`,
    );
  }
}
