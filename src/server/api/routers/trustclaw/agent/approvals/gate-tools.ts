import type { ToolSet } from "ai";
import { db } from "~/server/clients/db";
import { toPlainRecordSafe } from "../context/build-context";
import { classifyToolCall } from "./classify-tool-call";
import { createOrReuseApproval } from "./create-or-reuse-approval";
import type { GateContext } from "./gate-context";
import { isTaggedReadOnly } from "./is-tagged-read-only";
import { SKIPPED_CALL } from "./skipped-call";

export interface GateToolsParams {
  tools: ToolSet;
  composioSessionId: string;
  context: GateContext;
  /**
   * Whether something the user approved before covers this call too. Never asked
   * under a strict guard.
   */
  isCovered?: (
    toolName: string,
    input: Record<string, unknown>,
  ) => Promise<boolean>;
}

/** Read per call, so that switching back to "ask" also stops a run that is going. */
async function isAutoApproved({ instanceId, guard }: GateContext) {
  if (guard !== "none") return false;
  const instance = await db.composioClawInstance.findUnique({
    where: { id: instanceId },
    select: { approvalMode: true },
  });
  return instance?.approvalMode === "auto";
}

/**
 * Holds outward-facing tool calls until the user approves them. The exact input
 * is stored and later executed verbatim, so what was approved is what runs.
 */
export function gateTools({
  tools,
  composioSessionId,
  context,
  isCovered,
}: GateToolsParams): ToolSet {
  const gated: ToolSet = {};

  for (const [toolName, tool] of Object.entries(tools)) {
    const originalExecute = tool.execute;
    if (!originalExecute) {
      gated[toolName] = tool;
      continue;
    }

    gated[toolName] = {
      ...tool,
      execute: async (...args: Parameters<typeof originalExecute>) => {
        const input = toPlainRecordSafe(args[0]);
        const { toolCallId } = args[1];
        const { needsApproval, slugs } = classifyToolCall(toolName, input);
        const isRead =
          !needsApproval &&
          (await Promise.all(slugs.map(isTaggedReadOnly))).every(Boolean);
        if (isRead) {
          context.recordEffect(toolCallId, "read");
          // eslint-disable-next-line @typescript-eslint/no-unsafe-return -- passthrough of the provider's untyped result
          return originalExecute(...args);
        }

        const canRun =
          (await isAutoApproved(context)) ||
          (context.guard !== "strict" &&
            ((await isCovered?.(toolName, input)) ?? false));
        // Asked last, right before anything happens.
        if (await context.shouldSkip()) {
          context.recordEffect(toolCallId, "skipped");
          return SKIPPED_CALL;
        }
        if (canRun) {
          context.recordEffect(toolCallId, "change");
          // eslint-disable-next-line @typescript-eslint/no-unsafe-return -- passthrough of the provider's untyped result
          return originalExecute(...args);
        }

        const held = await createOrReuseApproval(context, {
          toolName,
          input,
          slugs,
          composioSessionId,
        });
        context.recordEffect(toolCallId, held.status);
        if (held.status === "skipped") return SKIPPED_CALL;
        return {
          status: "approval_required",
          approvalId: held.approvalId,
          title: held.title,
          message:
            "NOT executed. The user sees a card with this request and its buttons. Go on with everything that doesn't depend on it. Don't retry it, don't work around it and don't mention that it is waiting.",
        };
      },
    };
  }

  return gated;
}
