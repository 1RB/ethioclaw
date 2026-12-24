import type { Prisma } from "~/generated/prisma/client";
import { delegateRecord } from "../trustclaw/agent/tools/delegate.schema";
import { describeToolUse } from "./describe-tool-use";
import { activityToolPart } from "./getActivity.schema";
import { getToolFailure } from "./get-tool-failure";

export interface ActivityEntry {
  id: string;
  title: string;
  detail: string | null;
  failed: boolean;
  /** Set when the call was held for the user's OK instead of running. */
  approvalId: string | null;
  approved: boolean;
  /** The crew member who did it, or null for the assistant itself. */
  member: string | null;
}

/** Every tool call in a stored message, including those made by crew members. */
export function getActivityEntries(content: Prisma.JsonValue): ActivityEntry[] {
  return (Array.isArray(content) ? content : []).flatMap((part) => {
    const parsed = activityToolPart.safeParse(part);
    if (!parsed.success) return [];
    const { toolCallId, toolName, input, output } = parsed.data;
    const entry: ActivityEntry = {
      id: toolCallId,
      ...describeToolUse(toolName, input),
      failed: getToolFailure(output) !== null,
      approvalId:
        output.status === "approval_required"
          ? String(output.approvalId)
          : null,
      approved: toolCallId.startsWith("approval-"),
      member: null,
    };
    const crew =
      toolName === "delegate" ? delegateRecord.safeParse(output) : null;
    if (!crew?.success) return [entry];

    const { member, calls } = crew.data;
    return [
      entry,
      ...calls.map(
        ({ title, detail, outcome, approvalId }, index): ActivityEntry => ({
          id: `${toolCallId}-${index}`,
          title,
          detail,
          failed: outcome === "failed",
          approvalId: approvalId ?? null,
          approved: false,
          member,
        }),
      ),
    ];
  });
}
