import type { ToolSet } from "ai";
import { toPlainRecordSafe } from "../context/build-context";
import type { GateContext } from "../approvals/gate-context";
import { SKIPPED_CALL } from "../approvals/skipped-call";

/**
 * Tools that change nothing outside the conversation. A crew member's calls have
 * effects of their own, and `approve_request` and `change_settings` say themselves
 * when they do something.
 */
const READS = new Set([
  "memory_search",
  "panel_list",
  "acknowledge",
  "react",
  "withdraw_request",
  "approve_request",
  "change_settings",
  "delegate",
  // Files only ever reach the user.
  "read_file",
  "list_files",
  "attach_file",
  "create_file",
  "create_image",
  "send_file",
]);

function isRead(toolName: string, input: Record<string, unknown>): boolean {
  return (
    READS.has(toolName) || (toolName === "schedule" && input.action === "list")
  );
}

/**
 * Our own tools need no approval, but like any other change theirs don't start
 * while a newer message waits. Records what each call does.
 */
export function guardOwnTools(
  tools: ToolSet,
  {
    shouldSkip,
    recordEffect,
  }: Pick<GateContext, "shouldSkip" | "recordEffect">,
): ToolSet {
  const guarded: ToolSet = {};
  for (const [toolName, tool] of Object.entries(tools)) {
    const originalExecute = tool.execute;
    if (!originalExecute) {
      guarded[toolName] = tool;
      continue;
    }
    guarded[toolName] = {
      ...tool,
      execute: async (...args: Parameters<typeof originalExecute>) => {
        const { toolCallId } = args[1];
        if (isRead(toolName, toPlainRecordSafe(args[0]))) {
          recordEffect(toolCallId, "read");
        } else if (await shouldSkip()) {
          recordEffect(toolCallId, "skipped");
          return SKIPPED_CALL;
        } else {
          recordEffect(toolCallId, "change");
        }
        // eslint-disable-next-line @typescript-eslint/no-unsafe-return -- passthrough of the tool's untyped result
        return originalExecute(...args);
      },
    };
  }
  return guarded;
}
