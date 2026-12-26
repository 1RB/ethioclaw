import { NextResponse } from "next/server";
import { authorizeCron } from "~/app/api/cron/trustclaw/authorize";
import { env } from "~/env";
import { createEmbedding } from "~/server/clients/embedding-model";
import { workerEmbedInput } from "./route.schema";

/** An embedding for the worker, which has no way to the AI Gateway. */
export async function POST(request: Request) {
  const refusal = authorizeCron(request);
  if (refusal) return refusal;
  if (env.IS_WORKER === "true") {
    return NextResponse.json({ error: "Not from here" }, { status: 404 });
  }
  const parsed = workerEmbedInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }
  return NextResponse.json(await createEmbedding(parsed.data.text));
}

export const maxDuration = 60;
