import { db } from "~/server/clients/db";

/** Whether a reply waits for the user on a card. */
export async function hasPendingApproval(
  instanceId: string,
  replyId: string,
): Promise<boolean> {
  const approval = await db.approval.findFirst({
    where: {
      instanceId,
      messageId: replyId,
      status: "pending",
      expiresAt: { gt: new Date() },
    },
    select: { id: true },
  });
  return approval !== null;
}
