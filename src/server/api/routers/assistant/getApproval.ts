import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { describeApp } from "../trustclaw/agent/approvals/describe-app";
import { stripLegacyTitle } from "../trustclaw/agent/approvals/strip-legacy-title";
import { toPlainRecordSafe } from "../trustclaw/agent/context/build-context";
import { getApprovalState, INTERRUPTED_MESSAGE } from "./get-approval-state";
import { getApprovalInput } from "./getApproval.schema";
import { listSavedOrigins } from "~/server/saved-logins/list-saved-origins";
import { requireInstance } from "./require-instance";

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
        inputHash: true,
        originalInput: true,
        resultNote: true,
        messageId: true,
      },
    });
    if (!approval) throw new TRPCError({ code: "NOT_FOUND" });

    const { expiresAt, decidedAt, status, originalInput, ...approvalRow } =
      approval;
    const rest = {
      ...approvalRow,
      title: stripLegacyTitle(approval.title, approval.slugs),
      app: describeApp(approval.slugs),
      wasEdited: originalInput !== null,
      decidedAt,
    };
    const state = getApprovalState({
      status,
      expiresAt,
      decidedAt,
      error: approval.error,
    });
    const callInput = toPlainRecordSafe(approval.input);
    const savedOrigins = await listSavedOrigins(instanceId, callInput);
    if (state === "interrupted") {
      return {
        ...rest,
        input: callInput,
        savedOrigins,
        status: "failed" as const,
        error: approval.error ?? INTERRUPTED_MESSAGE,
      };
    }
    return { ...rest, input: callInput, savedOrigins, status: state };
  });
