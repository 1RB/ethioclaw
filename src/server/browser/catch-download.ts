import type { Download } from "playwright-core";
import { withTimeout } from "~/server/with-timeout";
import { FileError } from "~/server/files/file-error";
import type { FileInfo } from "~/server/files/file-info";
import { STORAGE_LIMITS } from "~/server/files/file-limits";
import { formatSize } from "~/server/files/format-size";
import { saveFile } from "~/server/files/save-file";
import type { BrowserSession } from "./session-store";

const LIMIT_MS = 120_000;
/** So that a page can't fill up everything by itself. */
const MAX_AT_ONCE = 5;
const MAX_IN_ALL = 50;
const TOO_LARGE = `It is larger than ${formatSize(STORAGE_LIMITS.maxBytes)}, so it wasn't kept.`;

export interface CaughtDownload {
  name: string;
  url: string;
  /** Stops it, since it is too large. */
  refuse: () => void;
  result: FileInfo | { error: string } | null;
  /** Settles once there is a result, and never fails. */
  done: Promise<void>;
}

async function readAll(download: Download): Promise<Buffer> {
  const { maxBytes } = STORAGE_LIMITS;
  const chunks: Buffer[] = [];
  let length = 0;
  const stream = await download.createReadStream();
  for await (const chunk of stream) {
    if (!Buffer.isBuffer(chunk)) continue;
    length += chunk.length;
    if (length > maxBytes) {
      stream.destroy();
      throw new FileError(TOO_LARGE);
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, length);
}

/** Keeps a file that a page gave out, among the files of the conversation. */
export function catchDownload(
  session: BrowserSession,
  download: Download,
): void {
  const { instanceId, downloads } = session;
  const name = download.suggestedFilename();
  let isTooLarge = false;
  const caught: CaughtDownload = {
    name,
    url: download.url(),
    refuse: () => {
      if (isTooLarge || caught.result) return;
      isTooLarge = true;
      download.cancel().catch(() => undefined);
    },
    result: null,
    done: Promise.resolve(),
  };
  session.downloadCount++;
  const isTooMany =
    downloads.filter(({ result }) => !result).length >= MAX_AT_ONCE;
  if (isTooMany || session.downloadCount > MAX_IN_ALL) {
    if (session.downloadCount === MAX_IN_ALL + 1) {
      caught.result = {
        error: `This browser downloaded ${MAX_IN_ALL} files already, so it takes no more.`,
      };
      downloads.push(caught);
    }
    download.cancel().catch(() => undefined);
    return;
  }
  const keep = async () => {
    try {
      const bytes = await withTimeout(
        readAll(download),
        LIMIT_MS,
        "The download takes too long",
      );
      caught.result = await saveFile(instanceId, {
        name,
        bytes,
        origin: "browser",
      });
    } catch (error) {
      if (!(error instanceof FileError) && !isTooLarge) {
        console.error("[browser] a download failed:", error);
      }
      caught.result = {
        error: isTooLarge
          ? TOO_LARGE
          : error instanceof FileError
            ? error.message
            : "It couldn't be downloaded.",
      };
      download.cancel().catch(() => undefined);
    }
    download.delete().catch(() => undefined);
  };
  caught.done = keep();
  downloads.push(caught);
}
