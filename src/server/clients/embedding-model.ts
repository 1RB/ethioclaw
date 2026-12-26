import { embed } from "ai";
import {
  workerEmbedOutput,
  type WorkerEmbedOutput,
} from "~/app/api/worker/embed/route.schema";
import { env } from "~/env";

const TIMEOUT_MS = 30_000;

async function askApp(text: string): Promise<WorkerEmbedOutput> {
  const response = await fetch(
    new URL("/api/worker/embed", env.NEXT_PUBLIC_APP_URL),
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${env.CRON_SECRET}`,
      },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    },
  );
  if (!response.ok) throw new Error(`No embedding: ${response.status}`);
  return workerEmbedOutput.parse(await response.json());
}

/** Use `embedText`, which counts it. The worker has no key and asks the app. */
export async function createEmbedding(
  text: string,
): Promise<WorkerEmbedOutput> {
  if (env.IS_WORKER === "true") return askApp(text);
  const { embedding, usage } = await embed({
    model: "openai/text-embedding-3-large",
    value: text,
    providerOptions: { openai: { dimensions: 1024 } },
  });
  return { embedding, tokens: usage.tokens || 0 };
}
