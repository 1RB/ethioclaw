import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { describeToolUse } from "./describe-tool-use";
import { activityToolPart, getActivityInput } from "./getActivity.schema";
import { getToolFailure } from "./get-tool-failure";
import { requireInstance } from "./require-instance";

type Outcome = "done" | "failed" | "held" | "skipped" | "expired";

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

    const heldIds = page.flatMap(({ content }) =>
      (Array.isArray(content) ? content : []).flatMap((part) => {
        const parsed = activityToolPart.safeParse(part);
        const id = parsed.success ? parsed.data.output.approvalId : null;
        return typeof id === "string" ? [id] : [];
      }),
    );
    const approvals = new Map(
      (
        await db.approval.findMany({
          where: { instanceId, id: { in: heldIds } },
          select: { id: true, status: true, expiresAt: true },
        })
      ).map((approval) => [approval.id, approval]),
    );

    const items = page.flatMap((message) => {
      const parts: unknown[] = Array.isArray(message.content)
        ? message.content
        : [];
      return parts
        .flatMap((part) => {
          const parsed = activityToolPart.safeParse(part);
          if (!parsed.success) return [];
          const call = parsed.data;
          const description = describeToolUse(call.toolName, call.input);
          let outcome: Outcome = getToolFailure(call.output) ? "failed" : "done";
          if (call.output.status === "approval_required") {
            const approval = approvals.get(String(call.output.approvalId));
            // An approved call is listed by the entry for its actual run.
            if (approval && ["approved", "failed"].includes(approval.status)) {
              return [];
            }
            outcome =
              approval?.status === "denied"
                ? "skipped"
                : approval && approval.expiresAt > new Date()
                  ? "held"
                  : "expired";
          }
          return [
            {
              id: call.toolCallId,
              ...description,
              outcome,
              approved: call.toolCallId.startsWith("approval-"),
              source: message.source,
              at: message.createdAt,
            },
          ];
        })
        .reverse();
    });

    return {
      items,
      nextCursor: hasMore
        ? page[page.length - 1]?.createdAt.toISOString()
        : undefined,
    };
  });
