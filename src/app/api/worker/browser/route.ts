import { NextResponse } from "next/server";
import { authorizeCron } from "~/app/api/cron/trustclaw/authorize";
import { runApprovedBrowserCall } from "~/server/browser/run-browser-call";
import { hasBrowser } from "~/server/browser/session-store";
import { workerBrowserInput } from "./route.schema";

/** Runs a call that was approved, on the page this process has open. */
export async function POST(request: Request) {
  const refusal = authorizeCron(request);
  if (refusal) return refusal;
  if (!hasBrowser()) {
    return NextResponse.json({ error: "No browser here" }, { status: 404 });
  }
  const parsed = workerBrowserInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }
  const { key, call, secrets } = parsed.data;
  return NextResponse.json(await runApprovedBrowserCall(key, call, secrets));
}
