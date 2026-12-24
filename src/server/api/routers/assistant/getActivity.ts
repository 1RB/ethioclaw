import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { getActivityEntries } from "./get-activity-entries";
import { getActivityInput } from "./getActivity.schema";
import { getApprovalState } from "./get-approval-state";
import { requireInstance } from "./require-instance";

type Outcome =
  | "done"
  | "failed"
  | "held"
  | "running"
  | "interrupted"
  | "skipped"
  | "withdrawn"
  | "expired";

/** null when the entry for the approved call's actual run says it instead. */
function getHeldOutcome(
  approval: Parameters<typeof getApprovalState>[0] | undefined,
): Outcome | null {
  if (!approval) return "expired";
  const state = getApprovalState(approval);
  switch (state) {
    case "approved":
    case "failed":
      return null;
    case "pending":
      return "held";
    case "executing":
      return "running";
    case "denied":
      return "skipped";
    case "withdrawn":
    case "replaced":
      return "withdrawn";
    case "expired":
    case "interrupted":
      return state;
  }
}

export const getActivity = protectedProcedure
  .input(getActivityInput)
  .query(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);

    const messages = await db.message.findMany({
      where: {
        instanceId,
        role: "assistant",
        ...(input.cursor && { createdAt: { lt: new Date(input.cursor) } }),
      },
      orderBy: { createdAt: "desc" },
      take: input.limit + 1,
      select: { content: true, source: true, createdAt: true },
    });
    const hasMore = messages.length > input.limit;
    const page = messages.slice(0, input.limit);

    const entries = page.flatMap((message) =>
      getActivityEntries(message.content)
        .map((entry) => ({
          ...entry,
          source: message.source,
          at: message.createdAt,
        }))
        .reverse(),
    );
    const approvals = new Map(
      (
        await db.approval.findMany({
          where: {
            instanceId,
            id: { in: entries.flatMap((e) => e.approvalId ?? []) },
          },
          select: { id: true, status: true, expiresAt: true, decidedAt: true },
        })
      ).map((approval) => [approval.id, approval]),
    );

    const items = entries.flatMap(({ approvalId, failed, ...entry }) => {
      const outcome =
        approvalId === null
          ? failed
            ? "failed"
            : "done"
          : getHeldOutcome(approvals.get(approvalId));
      return outcome ? [{ ...entry, outcome }] : [];
    });

    return {
      items,
      nextCursor: hasMore
        ? page[page.length - 1]?.createdAt.toISOString()
        : undefined,
    };
  });
