import type { Prisma } from "~/generated/prisma/client";
import { delegateRecord } from "../trustclaw/agent/tools/delegate.schema";
import { describeActivity } from "./describe-activity";
import { isSilentTool } from "./describe-tool-use";
import { activityToolPart } from "./getActivity.schema";
import { getToolFailure } from "./get-tool-failure";

const RAN_PREFIX = "approval-";

export interface ActivityEntry {
  id: string;
  title: string;
  detail: string | null;
  failed: boolean;
  /** Set when the call was held for the user's OK instead of running. */
  approvalId: string | null;
  /** Set when this is the run of a call the user approved. */
  ranApprovalId: string | null;
  /** The crew member who did it, or null for the assistant itself. */
  member: string | null;
}

/** Every tool call in a stored message, including those made by crew members. */
export function getActivityEntries(content: Prisma.JsonValue): ActivityEntry[] {
  return (Array.isArray(content) ? content : []).flatMap((part) => {
    const parsed = activityToolPart.safeParse(part);
    if (!parsed.success) return [];
    const { toolCallId, toolName, output } = parsed.data;
    const isSkipped =
      output.status === "skipped_new_message" || output.created === false;
    if (isSilentTool(toolName) || isSkipped) return [];
    const entry: ActivityEntry = {
      id: toolCallId,
      ...describeActivity(parsed.data),
      failed: getToolFailure(output) !== null,
      approvalId:
        output.status === "approval_required"
          ? String(output.approvalId)
          : null,
      ranApprovalId: toolCallId.startsWith(RAN_PREFIX)
        ? toolCallId.slice(RAN_PREFIX.length)
        : null,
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
          ranApprovalId: null,
          member,
        }),
      ),
    ];
  });
}
