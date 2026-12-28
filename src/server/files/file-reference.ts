/**
 * Stands for a stored file in a request to Claude. The app puts the bytes in right
 * before it sends the request on, see `inline-files.ts`, so they never travel with
 * a call of the worker, which has to stay small. The name can't be an address.
 */
const PREFIX = "https://stored-file.invalid/";

export interface FileReference {
  instanceId: string;
  fileId: string;
  /** A file in this archive. */
  entry?: string;
  /** Of a PDF, counted from 1. */
  pages?: { first: number; last: number };
}

export function toReferenceUrl({
  instanceId,
  fileId,
  entry,
  pages,
}: FileReference): string {
  const url = new URL(`${PREFIX}${instanceId}/${fileId}`);
  if (entry) url.searchParams.set("entry", entry);
  if (pages) url.searchParams.set("pages", `${pages.first}-${pages.last}`);
  return url.href;
}

export function hasReference(text: string): boolean {
  return text.includes(PREFIX);
}

export function parseReferenceUrl(address: string): FileReference | null {
  if (!address.startsWith(PREFIX)) return null;
  const { pathname, searchParams } = new URL(address);
  const [, instanceId, fileId] = pathname.split("/");
  if (!instanceId || !fileId) return null;
  const pages = /^(\d+)-(\d+)$/.exec(searchParams.get("pages") ?? "");
  const entry = searchParams.get("entry");
  return {
    instanceId,
    fileId,
    ...(entry && { entry }),
    ...(pages && {
      pages: { first: Number(pages[1]), last: Number(pages[2]) },
    }),
  };
}

/** How many pages are meant, to tell what looking at them costs. */
export function countPages(address: string): number {
  const pages = parseReferenceUrl(address)?.pages;
  return pages ? pages.last - pages.first + 1 : 1;
}
