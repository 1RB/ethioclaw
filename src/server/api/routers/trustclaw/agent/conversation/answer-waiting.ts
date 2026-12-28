import { claimConversation } from "./claim-conversation";
import { runUntilDone } from "./run-until-done";
import { withInstanceLock } from "./with-instance-lock";

/** Answers what waits, unless a run is alive that will. Resolves when done. */
export async function answerWaiting(instanceId: string): Promise<void> {
  const runId = crypto.randomUUID();
  const isClaimed = await withInstanceLock(instanceId, (tx, instance) =>
    claimConversation(tx, instance, runId),
  );
  if (isClaimed) await runUntilDone(instanceId, runId);
}
