import { getToolName } from "ai";
import type { DynamicToolUIPart, ToolUIPart } from "ai";
import { z } from "zod";
import { getToolFailure } from "~/server/api/routers/assistant/get-tool-failure";

const record = z.record(z.unknown());

const approvalRequired = z.object({
  status: z.literal("approval_required"),
  approvalId: z.string().min(1),
});

const MAY_HAVE_RUN =
  "Stopped before it reported back. It may or may not have gone through.";

export type ToolPart = DynamicToolUIPart | ToolUIPart;

export interface ToolLogEntry {
  id: string;
  toolName: string;
  status: "executing" | "complete" | "error" | "held" | "stopped";
  args: Record<string, unknown>;
  result?: unknown;
  error: string | null;
}

const crewApprovals = z.object({
  waitingForApproval: z.array(z.object({ approvalId: z.string() })),
});

/** Approvals raised by this call, or by the crew member it was handed to. */
export function getPartApprovalIds(part: ToolPart): string[] {
  if (part.state !== "output-available") return [];
  const own = approvalRequired.safeParse(part.output);
  if (own.success) return [own.data.approvalId];
  const crew = crewApprovals.safeParse(part.output);
  return crew.success
    ? crew.data.waitingForApproval.map(({ approvalId }) => approvalId)
    : [];
}

/** `isLive` is false once the reply has ended, when a pending call can no longer finish. */
export function toLogEntry(part: ToolPart, isLive: boolean): ToolLogEntry {
  const args = record.safeParse(part.input);
  const entry = {
    id: part.toolCallId,
    toolName: getToolName(part),
    args: args.success ? args.data : {},
    error: null,
  };

  if (part.state === "output-error") {
    return { ...entry, status: "error", error: part.errorText };
  }
  if (part.state !== "output-available") {
    if (isLive) return { ...entry, status: "executing" };
    // Without its full input a call never started, so there is nothing to doubt.
    const mayHaveRun = part.state === "input-available";
    return {
      ...entry,
      status: "stopped",
      error: mayHaveRun ? MAY_HAVE_RUN : null,
    };
  }
  if (approvalRequired.safeParse(part.output).success) {
    return { ...entry, status: "held", result: part.output };
  }

  const output = record.safeParse(part.output);
  const error = output.success ? getToolFailure(output.data) : null;
  return {
    ...entry,
    status: error ? "error" : "complete",
    result: part.output,
    error,
  };
}
