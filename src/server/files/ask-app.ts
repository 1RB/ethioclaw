import type { WorkerFilesInput } from "~/app/api/worker/files/route.schema";
import { z } from "zod";
import { env } from "~/env";
import { FileError } from "./file-error";

/** Transcribing a long recording takes minutes. */
const TIMEOUT_MS = 290_000;

const refusal = z.object({ error: z.string() });

/** Has the app do for the worker what needs a key. Answers with its JSON. */
export async function askApp(input: WorkerFilesInput): Promise<unknown> {
  const response = await fetch(
    new URL("/api/worker/files", env.NEXT_PUBLIC_APP_URL),
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${env.CRON_SECRET}`,
      },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    },
  );
  if (response.status === 422) {
    const { error } = refusal.parse(await response.json());
    throw new FileError(error);
  }
  if (!response.ok) {
    throw new Error(`The app refused ${input.action}: ${response.status}`);
  }
  return response.json();
}
