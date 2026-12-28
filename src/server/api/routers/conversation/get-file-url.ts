export function getFileUrl(fileId: string): string {
  return `/api/files/${encodeURIComponent(fileId)}`;
}
