import { fileInfoSelect, toFileInfo } from "~/server/files/file-info";
import type { StoredFilePart } from "../stored-content.schema";
import type { Tx } from "./with-instance-lock";

/**
 * Makes files a part of a message, in the order they were given. From then on they
 * are kept. Null if one is gone or still on its way.
 */
export async function attachFiles(
  tx: Tx,
  instanceId: string,
  fileIds: string[],
  { isVoice = false }: { isVoice?: boolean },
): Promise<StoredFilePart[] | null> {
  if (fileIds.length === 0) return [];
  const ids = [...new Set(fileIds)];
  const where = { instanceId, id: { in: ids }, status: "ready" as const };
  const rows = await tx.storedFile.findMany({ where, select: fileInfoSelect });
  if (rows.length !== ids.length) return null;
  await tx.storedFile.updateMany({ where, data: { isAttached: true } });
  return ids.flatMap((id) =>
    rows
      .filter((row) => row.id === id)
      .map((row) => ({
        type: "file" as const,
        ...toFileInfo(row),
        ...(isVoice && { isVoice: true as const }),
      })),
  );
}
