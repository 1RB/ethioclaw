import { callWorker } from "~/server/worker/call-worker";
import { clickElement, fillFields, openPage } from "./browser-actions";
import {
  browserResult,
  type BrowserCall,
  type BrowserResult,
} from "./browser-call.schema";
import { BrowserError } from "./browser-error";
import { hasBrowser } from "./session-store";

const ANSWER_LIMIT_MS = 120_000;
const MAY_HAVE_RUN =
  "The browser broke off, so this may have gone through. Look at the page before trying again.";
const NOT_REACHED = "The browser can't be reached. Nothing was done.";

function fail(error: string, isUncertain = false): BrowserResult {
  return { output: { successful: false, error }, isUncertain };
}

/** Runs a call in this process's browser. A failure is part of the result. */
export async function runBrowserCall(
  key: string,
  { toolName, input }: BrowserCall,
): Promise<BrowserResult> {
  let hasStarted = false;
  const start = () => {
    hasStarted = true;
  };
  try {
    const output =
      toolName === "browser_open"
        ? await openPage(key, input.url)
        : toolName === "browser_click"
          ? await clickElement(key, input, start)
          : await fillFields(key, input, start);
    return { output, isUncertain: false };
  } catch (error) {
    if (hasStarted) return fail(MAY_HAVE_RUN, true);
    if (error instanceof BrowserError) return fail(error.message);
    console.error("[browser] a call failed:", error);
    return fail("The browser didn't answer. Nothing was done.");
  }
}

/** Runs an approved call where the page is open, which is usually the worker. */
export async function runApprovedBrowserCall(
  key: string,
  call: BrowserCall,
): Promise<BrowserResult> {
  if (hasBrowser()) return runBrowserCall(key, call);
  const { status, response } = await callWorker({
    path: "/api/worker/browser",
    body: { key, call },
    timeoutMs: ANSWER_LIMIT_MS,
    // Nothing else can do it, so it is worth a try.
    ignoresPause: true,
  });
  if (status === "unsent") return fail(NOT_REACHED);
  // It may have begun before the connection was lost.
  if (status === "lost") return fail(MAY_HAVE_RUN, true);
  if (!response.ok) return fail(NOT_REACHED);
  const parsed = browserResult.safeParse(
    await response.json().catch(() => null),
  );
  return parsed.success ? parsed.data : fail(MAY_HAVE_RUN, true);
}
