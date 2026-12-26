import { z } from "zod";
import { env } from "~/env";

const PAUSE_MS = 30_000;
let pausedUntil = 0;

/** Whether work goes to another server. Never true on that server itself. */
export function hasWorker(): boolean {
  return env.IS_WORKER !== "true" && !!env.WORKER_URL;
}

interface CallWorkerOptions {
  path: string;
  body: Record<string, unknown>;
  /** For the answer to begin. Its body may take as long as it likes. */
  timeoutMs: number;
  /** For what nothing but the worker can do. */
  ignoresPause?: boolean;
}

export type WorkerAnswer =
  | { status: "answered"; response: Response }
  /** It never heard of this. */
  | { status: "unsent"; response: null }
  /** No answer came, but it may have begun. */
  | { status: "lost"; response: null };

const refusedConnection = z.object({
  cause: z.object({
    code: z.enum([
      "ECONNREFUSED",
      "ENOTFOUND",
      "EAI_AGAIN",
      "EHOSTUNREACH",
      "ENETUNREACH",
      "UND_ERR_CONNECT_TIMEOUT",
    ]),
  }),
});

/**
 * Asks the worker to do something. After it failed to answer it is left alone for
 * a moment, so that a server that is down doesn't make every message slow.
 */
export async function callWorker({
  path,
  body,
  timeoutMs,
  ignoresPause = false,
}: CallWorkerOptions): Promise<WorkerAnswer> {
  const isPaused = !ignoresPause && Date.now() < pausedUntil;
  if (!hasWorker() || isPaused) return { status: "unsent", response: null };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let status: "unsent" | "lost" = "lost";
  try {
    const response = await fetch(new URL(path, env.WORKER_URL), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.CRON_SECRET}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store",
    });
    if (response.status < 500) return { status: "answered", response };
    console.error("[worker] refused:", path, response.status);
  } catch (error) {
    if (refusedConnection.safeParse(error).success) status = "unsent";
    console.error("[worker] didn't answer:", path, error);
  } finally {
    clearTimeout(timer);
  }
  if (!ignoresPause) pausedUntil = Date.now() + PAUSE_MS;
  return { status, response: null };
}
