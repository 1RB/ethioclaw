import { chromium } from "playwright-core";
import { env } from "~/env";
import { withTimeout } from "~/server/with-timeout";
import { FileError } from "../file-error";
import { getKind } from "../reading/get-kind";
import { readFile } from "../read-file";

const CONNECT_LIMIT_MS = 10_000;
const RENDER_LIMIT_MS = 45_000;
const MAX_IMAGES = 30;
const MARGIN = "18mm";

/** `stored:<fileId>` as the address of a picture shows a stored file. */
async function insertImages(instanceId: string, html: string): Promise<string> {
  const ids = new Set(
    [...html.matchAll(/stored:([a-z0-9-]{10,64})/gi)].map(([, id]) => id!),
  );
  let shown = html;
  for (const id of [...ids].slice(0, MAX_IMAGES)) {
    const { name, mediaType, bytes } = await readFile(instanceId, id);
    if (getKind(name, mediaType) !== "image") {
      throw new FileError(`${name} isn't a picture, so it can't be shown.`);
    }
    shown = shown.replaceAll(
      `stored:${id}`,
      `data:${mediaType};base64,${bytes.toString("base64")}`,
    );
  }
  return shown;
}

/**
 * Prints a page with this process's browser. It runs no scripts and loads nothing,
 * so that what stands in it reaches nobody.
 */
export async function renderPdf(
  instanceId: string,
  html: string,
): Promise<Buffer> {
  if (!env.BROWSER_WS_URL) throw new Error("There is no browser here");
  const shown = await insertImages(instanceId, html);
  const browser = await chromium.connect(env.BROWSER_WS_URL, {
    timeout: CONNECT_LIMIT_MS,
  });
  const print = async () => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      serviceWorkers: "block",
      offline: true,
    });
    await context.route("**/*", (route) => route.abort());
    const page = await context.newPage();
    await page.setContent(shown, { waitUntil: "load" });
    return page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
    });
  };
  try {
    return await withTimeout(print(), RENDER_LIMIT_MS, "The page hangs");
  } finally {
    browser.close().catch(() => undefined);
  }
}
