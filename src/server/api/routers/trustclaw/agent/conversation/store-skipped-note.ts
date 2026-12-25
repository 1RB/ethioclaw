import { getSkippedNote } from "../../ai-limit/describe-limit";
import type { AiLimit } from "../../ai-limit/get-limits";
import { getUsageDay } from "../../ai-limit/usage-day";
import { toPrismaJson } from "../context/build-context";
import type { StoredTextPart } from "../stored-content.schema";
import { getNextCreatedAt } from "./add-message";
import { withInstanceLock } from "./with-instance-lock";

interface SkippedNoteParams {
  instanceId: string;
  limit: AiLimit;
  timezone: string;
}

/**
 * Says in the thread that a scheduled task was skipped, once a day. Returns the
 * note's id, or null if today already has one.
 */
export function storeSkippedNote({
  instanceId,
  limit,
  timezone,
}: SkippedNoteParams): Promise<string | null> {
  const id = `limit-${instanceId}-${getUsageDay()}`;
  const text: StoredTextPart = {
    type: "text",
    text: getSkippedNote(limit, timezone),
    isLimitNotice: true,
  };
  return withInstanceLock(instanceId, async (tx) => {
    // Like every scheduled reply it belongs to no turn, so the newest message can
    // still be edited or tried again.
    const { count } = await tx.message.createMany({
      data: [
        {
          id,
          instanceId,
          role: "assistant",
          source: "cron",
          content: toPrismaJson([text]),
          createdAt: await getNextCreatedAt(tx, instanceId),
        },
      ],
      skipDuplicates: true,
    });
    return count > 0 ? id : null;
  });
}
