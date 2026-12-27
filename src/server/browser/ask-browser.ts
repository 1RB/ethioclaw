import { callWorker, hasWorker } from "~/server/worker/call-worker";
import {
  controlReply,
  type ControlReply,
  type ControlRequest,
} from "./control/control.schema";
import { controlSession } from "./control/control-session";
import type { WatchRequest } from "./live/live-event.schema";
import { watchSession } from "./live/watch-session";
import { hasBrowser } from "./session-store";

const ANSWER_LIMIT_MS = 55_000;
const WATCH_LIMIT_MS = 10_000;

/** Whether there is a browser at all, in this process or on the worker. */
export function canBrowse(): boolean {
  return hasBrowser() || hasWorker();
}

/** Asks the browser for something, wherever it is. Null if it can't be reached. */
export async function askBrowser(
  request: ControlRequest,
): Promise<ControlReply | null> {
  if (hasBrowser()) return controlSession(request);
  const { response } = await callWorker({
    path: "/api/worker/browser",
    body: { control: request },
    timeoutMs: ANSWER_LIMIT_MS,
    ignoresPause: true,
  });
  if (!response?.ok) return null;
  const parsed = controlReply.safeParse(
    await response.json().catch(() => null),
  );
  return parsed.success ? parsed.data : null;
}

/** The live view as lines of JSON, or null if the browser can't be reached. */
export async function watchBrowser(
  request: WatchRequest,
): Promise<ReadableStream<Uint8Array> | null> {
  if (hasBrowser()) return watchSession(request);
  const { response } = await callWorker({
    path: "/api/worker/browser",
    body: { watch: request },
    timeoutMs: WATCH_LIMIT_MS,
    ignoresPause: true,
  });
  return response?.ok ? response.body : null;
}
