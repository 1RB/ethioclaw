import { after, NextResponse } from "next/server";
import { streamResponse } from "~/app/api/chat/stream-response";
import { authorizeCron } from "~/app/api/cron/trustclaw/authorize";
import { env } from "~/env";
import { startRun } from "~/server/api/routers/trustclaw/agent/conversation/start-run";
import { db } from "~/server/clients/db";
import { workerRunInput } from "./route.schema";

/**
 * Does a run that another server claimed. The answer carries what the run emits,
 * and the run goes on when nobody reads it.
 */
export async function POST(request: Request) {
  const refusal = authorizeCron(request);
  if (refusal) return refusal;
  if (env.IS_WORKER !== "true") {
    return NextResponse.json({ error: "Not a worker" }, { status: 404 });
  }

  const parsed = workerRunInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }
  const { instanceId, runId } = parsed.data;
  const instance = await db.composioClawInstance.findUnique({
    where: { id: instanceId },
    select: { activeRunId: true },
  });
  if (instance?.activeRunId !== runId) {
    return NextResponse.json(
      { error: "Not this run any more" },
      { status: 409 },
    );
  }

  const { channel, done } = startRun(instanceId, runId);
  after(done);
  return streamResponse(channel.read(), runId);
}
