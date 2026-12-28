import { env } from "~/env";
import { callWorker } from "~/server/worker/call-worker";
import { getOwnUrl } from "~/server/worker/get-own-url";
import type { ExecuteJobInput } from "./execute/route.schema";

const PATH = "/api/cron/trustclaw/execute";
const ANSWER_LIMIT_MS = 10_000;
/** The jobs are taken, by an earlier request whose answer got lost. */
const TAKEN = 403;

/**
 * Has one instance's jobs done by the worker, or by a fresh process of this app.
 * Asking both is safe, because the jobs can be taken only once.
 */
export async function dispatchJobs(jobs: ExecuteJobInput): Promise<boolean> {
  const { response: answer } = await callWorker({
    path: PATH,
    body: jobs,
    timeoutMs: ANSWER_LIMIT_MS,
  });
  if (answer?.ok || answer?.status === TAKEN) return true;

  try {
    const response = await fetch(`${getOwnUrl()}${PATH}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.CRON_SECRET}`,
      },
      body: JSON.stringify(jobs),
    });
    return response.ok || response.status === TAKEN;
  } catch (error) {
    console.error("[cron] dispatching failed:", error);
    return false;
  }
}
