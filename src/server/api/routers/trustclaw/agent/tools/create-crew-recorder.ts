import { db } from "~/server/clients/db";
import type { MessageSource } from "../setup";
import { RunRecorder } from "../run-recorder";

interface CrewRecorderParams {
  instanceId: string;
  /** The reply that the crew member works for. */
  replyId: string;
  runId: string;
  source: MessageSource;
}

/**
 * Records a crew member's calls while they work. The reply itself holds them only
 * once the whole task is done, so a run that is cut off would otherwise leave no
 * trace of what they had done. The row is "hidden": Activity lists it, and it
 * counts when asking what a turn did, but the thread doesn't show it.
 */
export async function createCrewRecorder({
  instanceId,
  replyId,
  runId,
  source,
}: CrewRecorderParams) {
  const { id: messageId } = await db.message.create({
    data: {
      instanceId,
      role: "assistant",
      messageType: "hidden",
      source,
      content: [],
      runId,
      replyToId: replyId,
    },
    select: { id: true },
  });
  const recorder = new RunRecorder({
    instanceId,
    messageId,
    runId,
    initialStatus: "complete",
  });

  /** Call once the same calls are on the reply's own row. */
  const discard = async () => {
    try {
      await db.message.updateMany({
        where: { id: messageId, instanceId },
        data: { content: [], runId: null, replacedAt: new Date() },
      });
    } catch (error) {
      console.error("[delegate] clearing progress failed:", error);
    }
  };
  return { recorder, discard };
}
