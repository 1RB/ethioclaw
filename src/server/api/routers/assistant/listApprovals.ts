import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { describeApp } from "../trustclaw/agent/approvals/describe-app";
import { stripLegacyTitle } from "../trustclaw/agent/approvals/strip-legacy-title";
import { toPlainRecordSafe } from "../trustclaw/agent/context/build-context";
import { requireInstance } from "./require-instance";

export const listApprovals = protectedProcedure.query(async ({ ctx }) => {
  const { id: instanceId } = await requireInstance(ctx.session.user.id);

  const rows = await db.approval.findMany({
    where: { instanceId, status: "pending", expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      toolName: true,
      slugs: true,
      input: true,
      source: true,
      createdAt: true,
      inputHash: true,
      resultNote: true,
      messageId: true,
      expiresAt: true,
    },
  });

  return rows.map((row) => ({
    ...row,
    title: stripLegacyTitle(row.title, row.slugs),
    app: describeApp(row.slugs),
    input: toPlainRecordSafe(row.input),
  }));
});
