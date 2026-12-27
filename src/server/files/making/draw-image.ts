import { workerDrawOutput } from "~/app/api/worker/files/route.schema";
import { env } from "~/env";
import { askApp } from "../ask-app";
import { runWorkersAi } from "../run-workers-ai";
import { drawingOutput } from "../workers-ai.schema";

const MODEL = "@cf/black-forest-labs/flux-1-schnell";
/** The most it takes. */
const STEPS = 8;

/** Draws a square JPEG. Null if nothing is set up for it. */
export async function drawImage(prompt: string): Promise<Buffer | null> {
  if (env.IS_WORKER === "true") {
    const { image } = workerDrawOutput.parse(
      await askApp({ action: "draw", prompt }),
    );
    return image === null ? null : Buffer.from(image, "base64");
  }
  const answer = await runWorkersAi(MODEL, { prompt, steps: STEPS });
  if (answer === null) return null;
  return Buffer.from(drawingOutput.parse(answer).result.image, "base64");
}
