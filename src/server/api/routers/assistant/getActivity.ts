import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { decodeCursor, encodeCursor } from "../conversation/cursor";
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

type StoredApproval = Parameters<typeof getApprovalState>[0];

/** null when the entry for the approved call's actual run says it instead. */
function getHeldOutcome(approval: StoredApproval | undefined): Outcome | null {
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
    case "interrupted":
      return approval.error ? null : state;
    case "expired":
      return state;
  }
}

export const getActivity = protectedProcedure
  .input(getActivityInput)
  .query(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);

    const cursor = input.cursor ? decodeCursor(input.cursor) : null;

    const messages = await db.message.findMany({
      where: {
        instanceId,
        role: "assistant",
        ...(cursor && {
          OR: [
            { createdAt: { lt: cursor.createdAt } },
            { createdAt: cursor.createdAt, id: { lt: cursor.id } },
          ],
        }),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: input.limit + 1,
      select: { id: true, content: true, source: true, createdAt: true },
    });
    const hasMore = messages.length > input.limit;
    const page = messages.slice(0, input.limit);
    const oldest = page.at(-1);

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
            id: {
              in: entries.flatMap((e) => e.approvalId ?? e.ranApprovalId ?? []),
            },
          },
          select: {
            id: true,
            status: true,
            expiresAt: true,
            decidedAt: true,
            error: true,
          },
        })
      ).map((approval) => [approval.id, approval]),
    );

    const items = entries.flatMap(
      ({ approvalId, ranApprovalId, failed, ...entry }) => {
        const wasCutOff =
          ranApprovalId !== null &&
          approvals.get(ranApprovalId)?.status === "executing";
        const outcome = approvalId
          ? getHeldOutcome(approvals.get(approvalId))
          : wasCutOff
            ? "interrupted"
            : failed
              ? "failed"
              : "done";
        return outcome
          ? [{ ...entry, approved: ranApprovalId !== null, outcome }]
          : [];
      },
    );

    return {
      items,
      nextCursor: hasMore && oldest ? encodeCursor(oldest) : undefined,
    };
  });
