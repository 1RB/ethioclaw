import { TRPCError } from "@trpc/server";
import { protectedProcedure } from "~/server/api/trpc";
import { db } from "~/server/clients/db";
import { createComposioClient } from "~/server/clients/composio";
import {
  deepSanitize,
  toPlainRecordSafe,
  toPrismaJson,
} from "../trustclaw/agent/context/build-context";
import { decideApprovalInput } from "./decideApproval.schema";
import { getToolFailure } from "./get-tool-failure";
import { requireInstance } from "./require-instance";

async function runHeldCall(approval: {
  toolName: string;
  input: Record<string, unknown>;
  composioSessionId: string;
}): Promise<{ output: Record<string, unknown>; error: string | null }> {
  try {
    const session = await createComposioClient().use(approval.composioSessionId);
    const tools = await session.tools();
    const execute = tools[approval.toolName]?.execute;
    if (!execute) {
      return { output: {}, error: "That tool is no longer available" };
    }
    const raw: unknown = await execute(approval.input, {
      toolCallId: crypto.randomUUID(),
      messages: [],
    });
    const output = toPlainRecordSafe(deepSanitize(raw));
    return { output, error: getToolFailure(output) };
  } catch (error) {
    return {
      output: {},
      error: error instanceof Error ? error.message : "The action failed",
    };
  }
}

export const decideApproval = protectedProcedure
  .input(decideApprovalInput)
  .mutation(async ({ ctx, input }) => {
    const { id: instanceId } = await requireInstance(ctx.session.user.id);
    const approve = input.decision === "approve";

    // Running the request as it was would ignore what the user just changed.
    if (input.edits?.length) {
      throw new TRPCError({
        code: "NOT_IMPLEMENTED",
        message: "Editing a request is not built yet",
      });
    }

    // The status check and the write are one statement, so a double tap or a
    // second device can never run the same action twice.
    const { count } = await db.approval.updateMany({
      where: {
        id: input.id,
        instanceId,
        status: "pending",
        expiresAt: { gt: new Date() },
        ...(input.expectedHash && { inputHash: input.expectedHash }),
      },
      data: {
        status: approve ? "executing" : "denied",
        decidedAt: new Date(),
      },
    });
    if (count === 0) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "This was already decided or has expired",
      });
    }

    const approval = await db.approval.findUniqueOrThrow({
      where: { id: input.id },
      select: {
        toolName: true,
        input: true,
        title: true,
        composioSessionId: true,
      },
    });
    const callInput = toPlainRecordSafe(approval.input);

    let text = `Skipped, as you asked: ${approval.title}`;
    let status: "denied" | "approved" | "failed" = "denied";
    const parts: Array<Record<string, unknown>> = [];

    if (approve) {
      const { output, error } = await runHeldCall({
        ...approval,
        input: callInput,
      });
      status = error ? "failed" : "approved";
      text = error
        ? `You approved this, but it didn't go through: ${approval.title}. ${error}`
        : `Done: ${approval.title}`;
      parts.push({
        type: "dynamic-tool",
        toolCallId: `approval-${input.id}`,
        toolName: approval.toolName,
        state: "output-available",
        input: callInput,
        output: error ? { ...output, successful: false, error } : output,
      });
      await db.approval.update({
        where: { id: input.id },
        data: { status, error },
      });
    }
    parts.push({ type: "text", text });

    // Recorded in the thread so the assistant knows the outcome next turn.
    const message = await db.message.create({
      data: {
        instanceId,
        role: "assistant",
        content: toPrismaJson(parts),
        source: "web",
      },
      select: { id: true, role: true, content: true },
    });

    return { status, message };
  });
