"use client";

import { ApprovalCard } from "../../../approval/approval-card";
import { getConnectionData } from "../../../tool-results/connections/schema";
import {
  getPartApprovalIds,
  toLogEntry,
  type ToolPart,
} from "../../../tool-results/tool-log-entry";
import type { ThreadActions } from "../thread/thread-context";
import { ConnectionActions } from "./connection-actions";
import { InlinePanel } from "./inline-panel";

interface ToolAttachmentProps extends Pick<ThreadActions, "onDecided"> {
  part: ToolPart;
  hiddenApprovals: string[];
}

/** What a tool call leaves in the thread for the person to see or act on. */
export function ToolAttachment({
  part,
  hiddenApprovals,
  onDecided,
}: ToolAttachmentProps) {
  const approvalIds = getPartApprovalIds(part);
  if (approvalIds.length > 0) {
    return approvalIds
      .filter((id) => !hiddenApprovals.includes(id))
      .map((id) => <ApprovalCard key={id} id={id} onDecided={onDecided} />);
  }

  const entry = toLogEntry(part, false);
  if (entry.status !== "complete") return null;
  if (entry.toolName === "panel_save") return <InlinePanel args={entry.args} />;

  const connections = Object.entries(
    getConnectionData(entry)?.results ?? {},
  ).flatMap(([toolkit, { redirect_url }]) =>
    redirect_url ? [{ toolkit, redirectUrl: redirect_url }] : [],
  );
  return connections.length > 0 ? (
    <ConnectionActions connections={connections} />
  ) : null;
}
