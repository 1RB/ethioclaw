import type { StepResult, ToolSet } from "ai";
import { db } from "~/server/clients/db";
import { toPrismaJson } from "../context/build-context";
import { toMessageParts } from "../to-message-parts";

/**
 * Saves a crew member's calls while they work. The main run stores a delegate
 * call only once it has finished, so a run that is stopped or hits the host's
 * time limit would otherwise leave no trace of actions already taken. The row is
 * "hidden": Activity lists it, but chat and the model's history don't.
 */
export function createDelegateJournal(instanceId: string) {
  let messageId: string | null = null;

  return {
    save: async (steps: StepResult<ToolSet>[]) => {
      const content = toPrismaJson(toMessageParts(steps));
      try {
        if (messageId) {
          await db.message.update({
            where: { id: messageId },
            data: { content },
          });
          return;
        }
        // The newest reply is the one this run is writing.
        const run = await db.message.findFirst({
          where: { instanceId, role: "assistant", messageType: "regular" },
          orderBy: { createdAt: "desc" },
          select: { source: true },
        });
        const row = await db.message.create({
          data: {
            instanceId,
            role: "assistant",
            messageType: "hidden",
            source: run?.source,
            content,
          },
          select: { id: true },
        });
        messageId = row.id;
      } catch (error) {
        console.error("[delegate] saving progress failed:", error);
      }
    },
    /** Call once the same calls are part of the delegate output. */
    clear: async () => {
      if (!messageId) return;
      try {
        await db.message.deleteMany({ where: { id: messageId, instanceId } });
      } catch (error) {
        console.error("[delegate] clearing progress failed:", error);
      }
    },
  };
}
