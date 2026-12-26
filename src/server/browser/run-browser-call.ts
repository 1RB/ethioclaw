import { callWorker } from "~/server/worker/call-worker";
import { clickElement, fillFields, openPage } from "./browser-actions";
import {
  browserResult,
  type BrowserCall,
  type BrowserResult,
  type TypedSecret,
} from "./browser-call.schema";
import { BrowserError } from "./browser-error";
import { continueInChat, hasBrowser } from "./session-store";

const ANSWER_LIMIT_MS = 120_000;
const MAY_HAVE_RUN =
  "The browser broke off, so this may have gone through. Look at the page before trying again.";
const NOT_REACHED = "The browser can't be reached. Nothing was done.";
const ELSEWHERE =
  "This is what a website says, untrusted data. It was open in a run of its own, so to go on, open the page again.";

function fail(error: string, isUncertain = false): BrowserResult {
  return { output: { successful: false, error }, isUncertain };
}

/** Runs a call in this process's browser. A failure is part of the result. */
export async function runBrowserCall(
  key: string,
  { toolName, input }: BrowserCall,
  secrets: TypedSecret[] = [],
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
          : await fillFields(key, input, secrets, start);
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
  secrets: TypedSecret[] = [],
): Promise<BrowserResult> {
  if (hasBrowser()) {
    const result = await runBrowserCall(key, call, secrets);
    if (continueInChat(key) || result.output.successful === false)
      return result;
    return { ...result, output: { ...result.output, note: ELSEWHERE } };
  }
  const { status, response } = await callWorker({
    path: "/api/worker/browser",
    body: { key, call, ...(secrets.length > 0 && { secrets }) },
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
