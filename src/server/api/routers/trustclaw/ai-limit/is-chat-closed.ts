import { db } from "~/server/clients/db";
import { getLiveRunId } from "../../conversation/get-live-run-id";
import { isStopWord } from "../agent/conversation/is-stop-word";
import { getReachedLimit } from "./get-limits";
import { readUsage } from "./read-usage";
import { getUsageDay } from "./usage-day";

/**
 * Whether the day's limit keeps this message out. One that is stored already isn't
 * new, so asking about it again gets the usual answer. Nor does it keep out the
 * word that stops what is under way, which no model has to read.
 */
export async function isChatClosed(
  instanceId: string,
  message: { id: string; text: string },
): Promise<boolean> {
  const { userId, ...run } = await db.composioClawInstance.findUniqueOrThrow({
    where: { id: instanceId },
    select: { userId: true, activeRunId: true, activeRunHeartbeatAt: true },
  });
  if (!getReachedLimit(await readUsage(userId, getUsageDay()))) return false;
  if (isStopWord(message.text) && getLiveRunId(run)) return false;
  return (await db.message.count({ where: { id: message.id } })) === 0;
}
