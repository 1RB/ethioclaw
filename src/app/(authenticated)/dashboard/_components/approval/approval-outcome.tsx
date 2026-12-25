import moment from "moment";
import type { RouterOutputs } from "~/clients/trpc";
import { ApprovalDetails } from "./approval-details";
import { ApprovalStateLine } from "./approval-state";
import { describeState } from "./describe-state";
import type { CardCall } from "./get-card-calls";
import { CardPart } from "./request-card";

interface ApprovalOutcomeProps {
  approval: RouterOutputs["assistant"]["getApproval"];
  calls: CardCall[];
  /** It was decided here and now. */
  draws: boolean;
}

function formatDecidedAt(date: Date | null): string | null {
  if (!date) return null;
  const at = moment(date);
  if (at.isSame(moment(), "day")) return at.format("h:mm A");
  return at.format(
    at.isSame(moment(), "year") ? "MMM D, h:mm A" : "MMM D, YYYY, h:mm A",
  );
}

/** What became of a request, in one line, and what was in it. */
export function ApprovalOutcome({
  approval,
  calls,
  draws,
}: ApprovalOutcomeProps) {
  const state = describeState(approval, formatDecidedAt(approval.decidedAt));
  const fields = calls.flatMap((call) => [...call.fields, ...call.details]);

  return (
    <CardPart>
      <div aria-live="polite">
        {state && <ApprovalStateLine {...state} draws={draws} />}
      </div>
      <div className="mt-1 -mb-2">
        <ApprovalDetails label="All details" fields={fields} />
      </div>
    </CardPart>
  );
}
