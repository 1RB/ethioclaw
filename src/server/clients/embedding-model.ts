import {
  workerEmbedOutput,
  type WorkerEmbedOutput,
} from "~/app/api/worker/embed/route.schema";
import { env } from "~/env";
import { workersAiOutput } from "./embedding-model.schema";

const MODEL = "@cf/baai/bge-m3";
// A reply waits for it.
const TIMEOUT_MS = 8_000;
/** Its start says enough of what a long text is about. */
const MAX_LENGTH = 6_000;

async function post(url: URL, token: string, text: string): Promise<Response> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ text }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`No embedding: ${response.status}`);
  return response;
}

/**
 * Use `embedText`, which counts it and doesn't throw. The worker has no key and
 * asks the app. Null if Workers AI isn't set up.
 */
export async function createEmbedding(
  fullText: string,
): Promise<WorkerEmbedOutput> {
  const text = fullText.slice(0, MAX_LENGTH);
  if (env.IS_WORKER === "true") {
    const url = new URL("/api/worker/embed", env.NEXT_PUBLIC_APP_URL);
    const response = await post(url, env.CRON_SECRET, text);
    return workerEmbedOutput.parse(await response.json());
  }
  const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_AI_TOKEN } = env;
  if (!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_AI_TOKEN) return null;
  const url = new URL(
    `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/ai/run/${MODEL}`,
  );
  const response = await post(url, CLOUDFLARE_AI_TOKEN, text);
  const { result } = workersAiOutput.parse(await response.json());
  // It doesn't say how many tokens it was.
  return { embedding: result.data[0] ?? [], tokens: 0 };
}
