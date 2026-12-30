import { db } from "~/server/clients/db";
import { storedContent } from "../stored-content.schema";
import type { GateContext } from "./gate-context";

/**
 * What the user wrote or said themselves in the turn of a reply. Nothing they
 * tapped or forwarded, no note, no scheduled task.
 */
export async function loadOwnMessages({
  instanceId,
  replyId,
}: Pick<GateContext, "instanceId" | "replyId">) {
  const rows = await db.message.findMany({
    where: {
      instanceId,
      role: "user",
      messageType: "regular",
      source: { not: "cron" },
      answeredById: replyId,
      deletedAt: null,
      // The server wrote what a tap asks for, and marks what was forwarded.
      contextNote: null,
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      content: true,
      source: true,
      createdAt: true,
      quotedApprovalId: true,
      quotedText: true,
    },
  });
  return rows.map(({ content, ...row }) => ({
    ...row,
    parts: storedContent.parse(content),
  }));
}
