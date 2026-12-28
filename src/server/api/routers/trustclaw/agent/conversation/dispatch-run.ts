import {
  RUN_VERSION,
  type WorkerRunInput,
} from "~/app/api/worker/run/route.schema";
import { callWorker, hasWorker } from "~/server/worker/call-worker";
import { claimConversation } from "./claim-conversation";
import { startRun } from "./start-run";
import { withInstanceLock } from "./with-instance-lock";

const ANSWER_LIMIT_MS = 5_000;

export interface DispatchedRun {
  runId: string;
  /** What the run emits. Null if another process has it and nothing can be heard. */
  events: ReadableStream<string> | null;
  /** The host must wait for this with `after`. Over at once if the worker runs it. */
  done: Promise<void>;
}

function runHere(instanceId: string, runId: string): DispatchedRun {
  const { channel, done } = startRun(instanceId, runId);
  return { runId, events: channel.read(), done };
}

/**
 * Takes the run back from a worker that didn't answer or has another version. It may have begun all the
 * same, which a reply with the run's id shows, and then the run stays there.
 * Otherwise another id shuts it out, since a run checks its id before each turn.
 */
function takeBack(instanceId: string, runId: string): Promise<string | null> {
  return withInstanceLock(instanceId, async (tx, instance) => {
    if (instance.activeRunId !== runId) return null;
    const begun = await tx.message.findFirst({
      where: { instanceId, runId },
      select: { id: true },
    });
    if (begun) return null;
    const nextId = crypto.randomUUID();
    const free = { ...instance, activeRunId: null, activeRunHeartbeatAt: null };
    // Lets go of the conversation if nothing waits any more.
    return (await claimConversation(tx, free, nextId)) ? nextId : null;
  });
}

/**
 * Has the run that was claimed done where it may take longest: on the worker if
 * there is one that answers, or else in this process.
 */
export async function dispatchRun(
  instanceId: string,
  runId: string,
): Promise<DispatchedRun> {
  if (!hasWorker()) return runHere(instanceId, runId);

  const { response } = await callWorker({
    path: "/api/worker/run",
    body: {
      instanceId,
      runId,
      version: RUN_VERSION,
    } satisfies WorkerRunInput,
    timeoutMs: ANSWER_LIMIT_MS,
  });
  if (response?.ok && response.body) {
    return {
      runId,
      events: response.body.pipeThrough(new TextDecoderStream()),
      done: Promise.resolve(),
    };
  }
  const ownId = await takeBack(instanceId, runId);
  return ownId
    ? runHere(instanceId, ownId)
    : { runId, events: null, done: Promise.resolve() };
}
