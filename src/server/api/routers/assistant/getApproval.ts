import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { toPlainRecordSafe } from "../trustclaw/agent/context/build-context";
import { getApprovalInput } from "./getApproval.schema";
import { requireInstance } from "./require-instance";

/** Longer than any host lets the approving request run. */
const EXECUTION_LIMIT_MS = 6 * 60 * 1000;

export const getApproval = protectedProcedure
  .input(getApprovalInput)
  .query(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);

    const approval = await db.approval.findFirst({
      where: { id: input.id, instanceId },
      select: {
        id: true,
        title: true,
        toolName: true,
        slugs: true,
        input: true,
        source: true,
        status: true,
        error: true,
        expiresAt: true,
        decidedAt: true,
        createdAt: true,
      },
    });
    if (!approval) throw new TRPCError({ code: "NOT_FOUND" });

    const { expiresAt, decidedAt, status, ...rest } = approval;
    if (
      status === "executing" &&
      decidedAt &&
      Date.now() - decidedAt.getTime() > EXECUTION_LIMIT_MS
    ) {
      return {
        ...rest,
        input: toPlainRecordSafe(approval.input),
        status: "failed" as const,
        error:
          "This was interrupted, so it may or may not have gone through. Check the app before trying again.",
      };
    }
    return {
      ...rest,
      input: toPlainRecordSafe(approval.input),
      status:
        status === "pending" && expiresAt <= new Date()
          ? ("expired" as const)
          : status,
    };
  });
