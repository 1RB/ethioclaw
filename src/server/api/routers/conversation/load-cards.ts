import type { Prisma } from "~/generated/prisma/client";
import { getApprovalState } from "../assistant/get-approval-state";
import { describeApp } from "../trustclaw/agent/approvals/describe-app";
import { stripLegacyTitle } from "../trustclaw/agent/approvals/strip-legacy-title";
import type { Tx } from "../trustclaw/agent/conversation/with-instance-lock";
import type { CardState } from "./card-state";

/** Approvals as the thread needs them, newest first. */
export async function loadCards(
  client: Tx,
  where: Prisma.ApprovalWhereInput & { instanceId: string },
  take = 1_000,
): Promise<CardState[]> {
  const rows = await client.approval.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      title: true,
      slugs: true,
      messageId: true,
      status: true,
      expiresAt: true,
      decidedAt: true,
      error: true,
    },
  });
  return rows.map(({ id, title, slugs, messageId, ...state }) => ({
    id,
    title: stripLegacyTitle(title, slugs),
    app: describeApp(slugs),
    messageId,
    status: getApprovalState(state),
  }));
}
