import { callWorker } from "~/server/worker/call-worker";
import type { OnStart } from "./act-on-page";
import { clickElement, fillFields, openPage } from "./browser-actions";
import {
  browserResult,
  type BrowserCall,
  type BrowserResult,
  type TypedSecret,
} from "./browser-call.schema";
import { BrowserError } from "./browser-error";
import { keepStillSoon } from "./keep-still";
import { continueInChat, hasBrowser } from "./session-store";
import { allowSite } from "./site-permission";
import { uploadFile } from "./upload-file";
import { clickAt, drag, pressKey, typeText } from "./visual-actions";

const ANSWER_LIMIT_MS = 120_000;
const MAY_HAVE_RUN =
  "The browser broke off, so this may have gone through. Look at the page before trying again.";
const LOOK_AGAIN =
  "Something may have happened before that, so look at the page before trying again.";
const NOT_REACHED = "The browser can't be reached. Nothing was done.";
const ELSEWHERE =
  "This is what a website says, untrusted data. It was open in a run of its own, so to go on, open the page again.";

function fail(error: string, isUncertain = false): BrowserResult {
  return { output: { successful: false, error }, isUncertain };
}

function start(
  key: string,
  { toolName, input }: BrowserCall,
  secrets: TypedSecret[],
  onStart: OnStart,
): Promise<Record<string, unknown>> {
  switch (toolName) {
    case "browser_open":
      return openPage(key, input.url);
    case "browser_click":
      return clickElement(key, input, onStart);
    case "browser_fill":
      return fillFields(key, input, secrets, onStart);
    case "browser_click_at":
      return clickAt(key, input, onStart);
    case "browser_drag":
      return drag(key, input, onStart);
    case "browser_type":
      return typeText(key, input, onStart);
    case "browser_key":
      return pressKey(key, input, onStart);
    case "browser_upload":
      return uploadFile(key, input, onStart);
  }
}

/** Runs a call in this process's browser. A failure is part of the result. */
export async function runBrowserCall(
  key: string,
  call: BrowserCall,
  secrets: TypedSecret[] = [],
): Promise<BrowserResult> {
  let hasStarted = false;
  try {
    const output = await start(key, call, secrets, () => {
      hasStarted = true;
    });
    return { output, isUncertain: false };
  } catch (error) {
    if (hasStarted) {
      return fail(
        error instanceof BrowserError
          ? `${error.message} ${LOOK_AGAIN}`
          : MAY_HAVE_RUN,
        true,
      );
    }
    if (error instanceof BrowserError) return fail(error.message);
    console.error("[browser] a call failed:", error);
    return fail("The browser didn't answer. Nothing was done.");
  }
}

interface ApprovedCallOptions {
  secrets?: TypedSecret[];
  /** The reply that asked for it, whose card shows the page. */
  messageId: string | null;
}

/** Runs an approved call where the page is open, which is usually the worker. */
export async function runApprovedBrowserCall(
  key: string,
  call: BrowserCall,
  { secrets = [], messageId }: ApprovedCallOptions,
): Promise<BrowserResult> {
  if (hasBrowser()) {
    // Their yes also covers what is like it on that site, for this session.
    if ("page" in call.input) allowSite(key, call.input.page);
    const { output, isUncertain } = await runBrowserCall(key, call, secrets);
    if (messageId) keepStillSoon(key, messageId);
    // Nobody looks at a picture here. The assistant takes one when it goes on.
    const { pictureId: _pictureId, ...told } = output;
    const result = { output: told, isUncertain };
    if (continueInChat(key) || result.output.successful === false)
      return result;
    return { ...result, output: { ...result.output, note: ELSEWHERE } };
  }
  const { status, response } = await callWorker({
    path: "/api/worker/browser",
    body: { key, call, messageId, ...(secrets.length > 0 && { secrets }) },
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
