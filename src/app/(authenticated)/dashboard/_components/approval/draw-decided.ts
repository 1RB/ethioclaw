import type { RouterOutputs } from "~/clients/trpc";
import type { ApprovalEdit } from "~/server/api/routers/assistant/decideApproval.schema";
import { describeEditedCall } from "~/server/api/routers/trustclaw/agent/approvals/describe-edited-call";
import { describeTargets } from "~/server/api/routers/trustclaw/agent/approvals/describe-targets";
import { getCallArguments } from "~/server/api/routers/trustclaw/agent/approvals/get-call-arguments";
import { editInput } from "./edit-input";

type Approval = RouterOutputs["assistant"]["getApproval"];

/**
 * The request as it is once the server has said that it went through or was
 * skipped, for until it is read again. Null for anything else: what went wrong,
 * and how much of it, only the stored one knows.
 */
export function drawDecided(
  approval: Approval,
  { status }: RouterOutputs["assistant"]["decideApproval"],
  edits: ApprovalEdit[],
): Approval | null {
  const decidedAt = new Date();
  if (status === "denied") return { ...approval, status, decidedAt };
  if (status !== "approved") return null;

  const isEdited = edits.length > 0;
  const input = editInput(approval.input, edits);
  return {
    ...approval,
    status,
    decidedAt,
    input,
    title: isEdited
      ? describeEditedCall(approval.slugs, input)
      : approval.title,
    wasEdited: approval.wasEdited || isEdited,
    resultNote: describeTargets(getCallArguments(input)),
  };
}
