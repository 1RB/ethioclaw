import { db } from "~/server/clients/db";
import { getUsageDayStart } from "../../ai-limit/usage-day";
import { storedContent } from "../stored-content.schema";

/** Whether the last reply before `createdAt` already says that the limit is reached. */
export async function isRepeatedNotice(
  instanceId: string,
  createdAt: Date,
): Promise<boolean> {
  const last = await db.message.findFirst({
    where: {
      instanceId,
      role: "assistant",
      messageType: "regular",
      replacedAt: null,
      createdAt: { gte: getUsageDayStart(), lt: createdAt },
    },
    orderBy: { createdAt: "desc" },
    select: { content: true },
  });
  return storedContent
    .parse(last?.content)
    .some((part) => part.type === "text" && part.isLimitNotice);
}
