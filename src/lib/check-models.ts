import moment, { type Moment } from "moment";
import { env } from "~/env";
import type { ServiceStatus } from "./system-status";

/** The page is public, and each check is a paid request, if a tiny one. */
const REUSE_SECONDS = 60;
const PAUSED: ServiceStatus = {
  status: "degraded",
  latencyMs: 0,
  message: "Paused",
};

let last: { checkedAt: Moment; status: Promise<ServiceStatus> } | null = null;

/** Asks for a single token: only a real request shows that there is credit left. */
async function askModel(apiKey: string): Promise<ServiceStatus> {
  const start = Date.now();
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-5-5",
        max_tokens: 1,
        messages: [{ role: "user", content: "Hi" }],
      }),
      signal: AbortSignal.timeout(8000),
    });
    const latencyMs = Date.now() - start;
    if (res.ok) return { status: "ok", latencyMs };
    if (res.status === 429 || res.status === 529) {
      return { status: "degraded", latencyMs, message: "Very busy" };
    }
    // A key or a bill that isn't accepted, which used-up credits are too.
    return res.status < 500
      ? { ...PAUSED, latencyMs }
      : { status: "error", latencyMs, message: "Service unavailable" };
  } catch (error) {
    console.error("[status] check failed:", error);
    return {
      status: "error",
      latencyMs: Date.now() - start,
      message: "Unreachable",
    };
  }
}

export function checkModels(): Promise<ServiceStatus> {
  const apiKey = env.ANTHROPIC_API_KEY;
  if (!apiKey) return Promise.resolve(PAUSED);
  if (!last || moment().diff(last.checkedAt, "seconds") >= REUSE_SECONDS) {
    last = { checkedAt: moment(), status: askModel(apiKey) };
  }
  return last.status;
}
