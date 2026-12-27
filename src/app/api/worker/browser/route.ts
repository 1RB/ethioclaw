import { NextResponse } from "next/server";
import { authorizeCron } from "~/app/api/cron/trustclaw/authorize";
import { controlSession } from "~/server/browser/control/control-session";
import { LIVE_HEADERS } from "~/server/browser/live/live-headers";
import { watchSession } from "~/server/browser/live/watch-session";
import { runApprovedBrowserCall } from "~/server/browser/run-browser-call";
import { hasBrowser } from "~/server/browser/session-store";
import { FileError } from "~/server/files/file-error";
import { pdfRequest } from "~/server/files/making/pdf-request.schema";
import { renderPdf } from "~/server/files/making/render-pdf";
import {
  workerBrowserInput,
  workerControlInput,
  workerWatchInput,
} from "./route.schema";

async function printPdf({
  instanceId,
  html,
}: {
  instanceId: string;
  html: string;
}) {
  try {
    const pdf = await renderPdf(instanceId, html);
    return new Response(new Uint8Array(pdf), {
      headers: { "Content-Type": "application/pdf" },
    });
  } catch (error) {
    if (!(error instanceof FileError)) throw error;
    return NextResponse.json({ error: error.message }, { status: 422 });
  }
}

/**
 * The one address of the worker for everything about its browser: a call that was
 * approved, on the page this process has open, the live view of that page, what the
 * user does there themselves, and printing PDFs.
 */
export async function POST(request: Request) {
  const refusal = authorizeCron(request);
  if (refusal) return refusal;
  if (!hasBrowser()) {
    return NextResponse.json({ error: "No browser here" }, { status: 404 });
  }
  const body: unknown = await request.json().catch(() => null);
  const printed = pdfRequest.safeParse(body);
  if (printed.success) return printPdf(printed.data.pdf);
  const watched = workerWatchInput.safeParse(body);
  if (watched.success) {
    return new Response(watchSession(watched.data.watch), {
      headers: LIVE_HEADERS,
    });
  }
  const controlled = workerControlInput.safeParse(body);
  if (controlled.success) {
    return NextResponse.json(await controlSession(controlled.data.control));
  }
  const parsed = workerBrowserInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }
  const { key, call, ...options } = parsed.data;
  return NextResponse.json(await runApprovedBrowserCall(key, call, options));
}
