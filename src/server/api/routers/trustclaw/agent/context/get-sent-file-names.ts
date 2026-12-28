import type { StoredPart } from "../stored-content.schema";

export function getSentFile(
  part: StoredPart,
): { fileId: string; name: string } | null {
  if (part.type !== "dynamic-tool" || part.output.sent !== true) return null;
  const { fileId, name } = part.output;
  return typeof fileId === "string" && typeof name === "string"
    ? { fileId, name }
    : null;
}

/** The names of files the assistant sent right after each other, from `fileId` on. */
export function getSentFileNames(
  parts: StoredPart[],
  fileId: string,
): string[] {
  const start = parts.findIndex((part) => getSentFile(part)?.fileId === fileId);
  if (start === -1) return [];
  const names: string[] = [];
  for (const part of parts.slice(start)) {
    const file = getSentFile(part);
    if (!file) break;
    names.push(file.name);
  }
  return names;
}
