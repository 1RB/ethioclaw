import { z } from "zod";
import type { StoredToolPart } from "../stored-content.schema";
import type { ToolResultOutput } from "../types";
import { toToolResultOutput } from "./build-context";
import {
  describeRequestState,
  type RequestApproval,
} from "./describe-request-state";

const heldCall = z.object({ approvalId: z.string() });
const crewHeld = z.object({ waitingForApproval: z.array(heldCall) });

export type Approvals = Map<string, RequestApproval>;

/** The requests that a call was held for. */
export function getHeldIds({ output }: StoredToolPart): string[] {
  const held = heldCall.safeParse(output);
  if (held.success) return [held.data.approvalId];
  const crew = crewHeld.safeParse(output);
  return crew.success
    ? crew.data.waitingForApproval.map(({ approvalId }) => approvalId)
    : [];
}

function describeNow(approvalId: string, approvals: Approvals) {
  const approval = approvals.get(approvalId);
  return approval && { approvalId, ...describeRequestState(approval) };
}

/**
 * The result of a call as the model reads it later: what was held says how that
 * stands now, and what was cut off says so.
 */
export function toHistoryOutput(
  { toolName, state, output, effect }: StoredToolPart,
  approvals: Approvals,
): ToolResultOutput {
  if (state === "input-available") {
    return toToolResultOutput({
      ...output,
      status: "unknown",
      message:
        effect === "read"
          ? "This was interrupted before it returned anything."
          : "This call was interrupted and may or may not have completed. Before doing it again, check whether it went through, or ask the user.",
    });
  }

  const held = heldCall.safeParse(output);
  if (held.success) {
    return toToolResultOutput(
      describeNow(held.data.approvalId, approvals) ?? output,
    );
  }
  if (toolName !== "delegate") return toToolResultOutput(output);

  const crew = crewHeld.safeParse(output);
  const current = {
    ...output,
    ...(crew.success && {
      waitingForApproval: undefined,
      requests: crew.data.waitingForApproval.map(
        ({ approvalId }) =>
          describeNow(approvalId, approvals) ?? { approvalId },
      ),
    }),
  };
  if ("error" in output || "note" in output) {
    return toToolResultOutput(JSON.parse(JSON.stringify(current)));
  }
  // Kept for Activity only; the crew member's result covers it here.
  return toToolResultOutput(
    JSON.parse(JSON.stringify({ ...current, calls: undefined })),
  );
}
