import type { Browser, BrowserContext, Page } from "playwright-core";
import { STORAGE_LIMITS } from "~/server/files/file-limits";
import type { CaughtDownload } from "./catch-download";

interface LimitedContext {
  browser: Browser;
  context: BrowserContext;
  /** Any tab of it, to ask the browser which context this is. */
  page: Page;
  downloads: CaughtDownload[];
}

/**
 * Stops a download once it is larger than what can be kept. Playwright hands out a
 * file only when all of it is on the browser's disk, and one can go on forever. It
 * listens to the browser, since a tab that opens for a download has begun it
 * before anything could listen to that tab.
 */
export async function limitDownloads({
  browser,
  context,
  page,
  downloads,
}: LimitedContext): Promise<void> {
  const asked = await context.newCDPSession(page);
  const { targetInfo } = await asked.send("Target.getTargetInfo");
  await asked.detach();

  const devtools = await browser.newBrowserCDPSession();
  context.on("close", () => void devtools.detach().catch(() => undefined));
  const addresses = new Map<string, string>();
  devtools.on("Browser.downloadWillBegin", ({ guid, url }) =>
    addresses.set(guid, url),
  );
  devtools.on(
    "Browser.downloadProgress",
    ({ guid, receivedBytes, totalBytes, state }) => {
      const url = addresses.get(guid);
      if (state !== "inProgress") addresses.delete(guid);
      if (
        url === undefined ||
        Math.max(receivedBytes, totalBytes) <= STORAGE_LIMITS.maxBytes
      ) {
        return;
      }
      addresses.delete(guid);
      for (const download of downloads) {
        if (download.url === url) download.refuse();
      }
      // It hears of every context, and this only finds a download of its own.
      devtools
        .send("Browser.cancelDownload", {
          guid,
          browserContextId: targetInfo.browserContextId,
        })
        .catch(() => undefined);
    },
  );
  // The events come with a setting for one context, which would undo Playwright's
  // own for this one. So it is made for an empty context.
  const { browserContextId } = await devtools.send(
    "Target.createBrowserContext",
    { disposeOnDetach: true },
  );
  await devtools.send("Browser.setDownloadBehavior", {
    behavior: "deny",
    browserContextId,
    eventsEnabled: true,
  });
}
