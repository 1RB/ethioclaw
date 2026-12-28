import { env } from "~/env";
import { FileError } from "./file-error";

const TIMEOUT_MS = 120_000;

/**
 * Asks a model on Cloudflare. Null if there are no keys, as on the worker. Throws
 * a FileError if it won't work with this input, however often it is asked.
 */
export async function runWorkersAi(
  model: string,
  input: Record<string, string | number | boolean>,
): Promise<unknown> {
  const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_AI_TOKEN } = env;
  if (!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_AI_TOKEN) return null;
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/ai/run/${model}`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${CLOUDFLARE_AI_TOKEN}`,
      },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    },
  );
  if (response.status === 400) {
    throw new FileError("The service couldn't work with that.");
  }
  if (!response.ok) {
    throw new Error(`Workers AI refused ${model}: ${response.status}`);
  }
  return response.json();
}
