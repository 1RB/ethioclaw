import { dispatchRun } from "./dispatch-run";

/** Does the run that was claimed when nobody listens to it as it happens. */
export async function runUntilDone(
  instanceId: string,
  runId: string,
): Promise<void> {
  const { events, done } = await dispatchRun(instanceId, runId);
  await events?.cancel().catch(() => undefined);
  await done;
}
