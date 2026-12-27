import { FileError } from "../file-error";
import { getStorageUrl } from "./get-storage-url";

const TIMEOUT_MS = 120_000;

async function request(
  url: string,
  init: RequestInit & { method: string },
): Promise<Response> {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok && response.status !== 404) {
    throw new Error(`Storage refused a ${init.method}: ${response.status}`);
  }
  return response;
}

function requireUrl(url: string | null): string {
  if (!url) throw new Error("The file is in a bucket that isn't set up here");
  return url;
}

export function getStorageKey(instanceId: string, fileId: string): string {
  return `files/${instanceId}/${fileId}`;
}

/** False if there is no bucket. */
export async function putObject(
  key: string,
  bytes: Uint8Array,
  mediaType: string,
): Promise<boolean> {
  const url = await getStorageUrl({
    method: "PUT",
    key,
    mediaType,
    size: bytes.length,
  });
  if (!url) return false;
  const response = await request(url, {
    method: "PUT",
    body: new Uint8Array(bytes),
    headers: { "content-type": mediaType },
  });
  if (!response.ok) throw new Error(`Storage refused a PUT: 404`);
  return true;
}

/** Null if it isn't there. Reads no further than the size it should have. */
export async function getObject(
  key: string,
  size: number,
): Promise<Buffer | null> {
  const url = requireUrl(await getStorageUrl({ method: "GET", key }));
  const response = await request(url, { method: "GET" });
  if (!response.ok || !response.body) return null;
  const chunks: Uint8Array[] = [];
  let length = 0;
  const reader = response.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > size) {
      void reader.cancel();
      throw new FileError("That file isn't the one that was shared.");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks, length);
}

/** How large it is and how it begins. Null if it isn't there or is empty. */
export async function getObjectStart(
  key: string,
  length: number,
): Promise<{ size: number; start: Buffer } | null> {
  const url = requireUrl(await getStorageUrl({ method: "GET", key }));
  const response = await fetch(url, {
    headers: { range: `bytes=0-${length - 1}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  // There is no first byte of an empty file.
  if (response.status === 404 || response.status === 416) return null;
  if (!response.ok) {
    throw new Error(`Storage refused a GET: ${response.status}`);
  }
  const total = /\/(\d+)$/.exec(response.headers.get("content-range") ?? "");
  const start = Buffer.from(await response.arrayBuffer());
  return { size: total ? Number(total[1]) : start.length, start };
}

/** Gone already is fine. */
export async function deleteObject(key: string): Promise<void> {
  const url = requireUrl(await getStorageUrl({ method: "DELETE", key }));
  await request(url, { method: "DELETE" });
}
