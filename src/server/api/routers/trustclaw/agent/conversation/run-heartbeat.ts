import { db } from "~/server/clients/db";
import { HEARTBEAT_MS } from "../run-status";

/** Shows that the conversation's run is alive. Returns how to end it. */
export function startRunHeartbeat(
  instanceId: string,
  runId: string,
): () => void {
  const beat = async () => {
    try {
      await db.composioClawInstance.updateMany({
        where: { id: instanceId, activeRunId: runId },
        data: { activeRunHeartbeatAt: new Date() },
      });
    } catch (error) {
      console.error("[agent] saving the heartbeat failed:", error);
    }
  };
  const timer = setInterval(() => void beat(), HEARTBEAT_MS);
  timer.unref();
  return () => clearInterval(timer);
}
