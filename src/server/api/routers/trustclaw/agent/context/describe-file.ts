import type { FileInfo } from "~/server/files/file-info";
import { formatSize } from "~/server/files/format-size";
import { escapeAppNote } from "./app-note";

/** A file in a line, enough to tell which one it is and to open it. */
export function describeFile(
  { fileId, name, mediaType, size }: FileInfo,
  note = "",
): string {
  const line = `[File: "${name}", ${mediaType}, ${formatSize(size)}, fileId: ${fileId}]`;
  return escapeAppNote(note ? `${line} ${note}` : line);
}
