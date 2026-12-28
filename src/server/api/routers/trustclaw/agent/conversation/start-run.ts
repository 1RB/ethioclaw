import { createRunChannel, type RunChannel } from "./create-run-channel";
import { countRun } from "~/server/worker/count-runs";
import { runConversation } from "./run-conversation";

/**
 * Starts the run that was claimed. The host must be told to wait for `done`,
 * with `after`, since nothing else keeps the process alive.
 */
export function startRun(
  instanceId: string,
  runId: string,
): { channel: RunChannel; done: Promise<void> } {
  const channel = createRunChannel(runId);
  const run = runConversation({
    instanceId,
    runId,
    emit: (event) => {
      channel.emit(event);
      if (event.type === "idle") channel.close();
    },
  })
    .catch((error) => console.error("[agent] the run broke off:", error))
    .finally(channel.close);
  const done = countRun(run);
  return { channel, done };
}
