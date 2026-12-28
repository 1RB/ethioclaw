import type { Prisma } from "~/generated/prisma/client";

/** What everyone may know of a file. Its bytes are only read with `readFile`. */
export interface FileInfo {
  fileId: string;
  name: string;
  mediaType: string;
  size: number;
  width?: number;
  height?: number;
}

export const fileInfoSelect = {
  id: true,
  name: true,
  mediaType: true,
  size: true,
  width: true,
  height: true,
} satisfies Prisma.StoredFileSelect;

type FileInfoRow = Prisma.StoredFileGetPayload<{
  select: typeof fileInfoSelect;
}>;

export function toFileInfo(row: FileInfoRow): FileInfo {
  const { id, name, mediaType, size, width, height } = row;
  return {
    fileId: id,
    name,
    mediaType,
    size,
    ...(width && height && { width, height }),
  };
}
