import { z } from "zod";
import { env } from "~/env";
import { callWorker, hasWorker } from "~/server/worker/call-worker";
import { FileError } from "../file-error";
import { MAX_HTML_BYTES } from "./pdf-request.schema";
import { renderPdf } from "./render-pdf";

const ANSWER_LIMIT_MS = 75_000;
const FAILED = "The PDF couldn't be made right now.";

const refusal = z.object({ error: z.string() });

/** Whether there is a browser that can print one. */
export function canMakePdf(): boolean {
  return !!env.BROWSER_WS_URL || hasWorker();
}

/** Makes a PDF of a page. Throws a FileError that says why it couldn't. */
export async function makePdf(
  instanceId: string,
  html: string,
): Promise<Buffer> {
  if (Buffer.byteLength(html) > MAX_HTML_BYTES) {
    throw new FileError("That is too much for one PDF. Split it up.");
  }
  if (env.BROWSER_WS_URL) {
    try {
      return await renderPdf(instanceId, html);
    } catch (error) {
      if (error instanceof FileError) throw error;
      console.error("[files] making a PDF failed:", error);
      throw new FileError(FAILED);
    }
  }
  const { response } = await callWorker({
    path: "/api/worker/browser",
    body: { pdf: { instanceId, html } },
    timeoutMs: ANSWER_LIMIT_MS,
    ignoresPause: true,
  });
  if (!response) throw new FileError(FAILED);
  if (!response.ok) {
    const parsed = refusal.safeParse(await response.json().catch(() => null));
    const isTold = response.status === 422 && parsed.success;
    throw new FileError(isTold ? parsed.data.error : FAILED);
  }
  return Buffer.from(await response.arrayBuffer());
}
