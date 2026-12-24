import { db } from "~/server/clients/db";
import { getStreamingMessage, type StreamingRun } from "~/server/clients/redis";
import { getRunStatus } from "./run-status";

/** The web reply that is still streaming and can be followed, if any. */
export async function getActiveRun(
  instanceId: string,
): Promise<StreamingRun | null> {
  const run = await getStreamingMessage(instanceId);
  if (!run) return null;

  // The key outlives a killed process, so the row has the last word.
  const row = await db.message.findFirst({
    where: { id: run.messageId, instanceId, runId: run.streamId },
    select: { runStatus: true, heartbeatAt: true },
  });
  return row && getRunStatus(row) === "running" ? run : null;
}
