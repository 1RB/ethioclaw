import moment from "moment";
import type { RouterOutputs } from "~/clients/trpc";
import { ApprovalDetails } from "./approval-details";
import { ApprovalHeader } from "./approval-header";
import { ApprovalStateLine } from "./approval-state";
import { describeState } from "./describe-state";
import { getCardCalls } from "./get-card-calls";

interface DecidedApprovalProps {
  approval: RouterOutputs["assistant"]["getApproval"];
}

function formatDecidedAt(date: Date | null): string | null {
  if (!date) return null;
  const at = moment(date);
  if (at.isSame(moment(), "day")) return at.format("h:mm A");
  return at.format(
    at.isSame(moment(), "year") ? "MMM D, h:mm A" : "MMM D, YYYY, h:mm A",
  );
}

export function DecidedApproval({ approval }: DecidedApprovalProps) {
  const { slugs, toolName, input, app, title, wasEdited, decidedAt } = approval;
  const state = describeState(approval, formatDecidedAt(decidedAt));
  const fields = getCardCalls(slugs, toolName, input).flatMap((call) => [
    ...call.fields,
    ...call.details,
  ]);

  return (
    <>
      <ApprovalHeader app={app} title={title} isEdited={wasEdited} />
      <div aria-live="polite">{state && <ApprovalStateLine {...state} />}</div>
      <div className="mt-1 -mb-2">
        <ApprovalDetails label="All details" fields={fields} />
      </div>
    </>
  );
}
