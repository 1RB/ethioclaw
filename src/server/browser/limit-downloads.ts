import type { Page } from "playwright-core";
import { STORAGE_LIMITS } from "~/server/files/file-limits";
import type { BrowserSession } from "./session-store";

/**
 * Stops a download once it is larger than what can be kept. Playwright hands out a
 * file only when all of it is on the browser's disk, and one can go on forever.
 */
export async function limitDownloads(
  session: BrowserSession,
  page: Page,
): Promise<void> {
  const devtools = await session.context.newCDPSession(page);
  const addresses = new Map<string, string>();
  devtools.on("Page.downloadWillBegin", ({ guid, url }) =>
    addresses.set(guid, url),
  );
  devtools.on(
    "Page.downloadProgress",
    ({ guid, receivedBytes, totalBytes, state }) => {
      const url = addresses.get(guid);
      if (state !== "inProgress") addresses.delete(guid);
      if (Math.max(receivedBytes, totalBytes) <= STORAGE_LIMITS.maxBytes) {
        return;
      }
      for (const download of session.downloads) {
        if (download.url === url) download.refuse();
      }
    },
  );
  await devtools.send("Page.enable");
}
