import moment from "moment";
import { ChevronDown } from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import { isPartlyDone } from "~/server/api/routers/trustclaw/agent/approvals/is-partly-done";
import { formatClock, formatDay } from "../conversation/thread/format-moment";
import { AppIcon } from "./app-icon";
import { ApprovalCalls } from "./approval-calls";
import { ApprovalStateLine } from "./approval-state";
import { AskAgain } from "./ask-again";
import { describeState } from "./describe-state";
import { getCardCalls } from "./get-card-calls";

interface DecidedApprovalProps {
  approval: RouterOutputs["assistant"]["getApproval"];
}

function formatDecidedAt(date: Date | null): string | null {
  if (!date) return null;
  const now = moment();
  const clock = formatClock(date);
  return now.isSame(date, "day")
    ? clock
    : `${formatDay(date, now.valueOf())} ${clock}`;
}

/** What became of a request, in two lines. All of it opens what was sent. */
export function DecidedApproval({ approval }: DecidedApprovalProps) {
  const { id, slugs, toolName, input, app, title, wasEdited } = approval;
  const state = describeState(approval, formatDecidedAt(approval.decidedAt));
  const calls = getCardCalls(slugs, toolName, input);

  return (
    <>
      <Collapsible>
        <div className="relative flex items-start gap-2.5">
          <span className="flex h-5.5 items-center">
            <AppIcon app={app} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-row font-medium tracking-normal text-pretty break-words">
              {title}
              {wasEdited && (
                <span className="text-muted-foreground text-detail font-normal whitespace-nowrap">
                  {" · Edited by you"}
                </span>
              )}
            </h3>
            <div aria-live="polite">
              {state && <ApprovalStateLine {...state} />}
            </div>
          </div>
          <CollapsibleTrigger
            aria-label="All details"
            data-holdable=""
            className="group text-muted-foreground focus-visible:after:ring-ring after:rounded-panel flex h-5.5 shrink-0 items-center outline-none after:absolute after:-inset-x-4 after:-inset-y-3 focus-visible:after:ring-2 focus-visible:after:ring-inset"
          >
            <ChevronDown
              aria-hidden
              className="size-4 transition-transform duration-150 group-data-[state=open]:rotate-180"
            />
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent>
          <div className="space-y-2.5 pt-4 pb-1">
            <p className="text-muted-foreground text-detail">{app.name}</p>
            <ApprovalCalls calls={calls} isWhole />
          </div>
        </CollapsibleContent>
      </Collapsible>
      <AskAgain
        approvalId={id}
        isPartlyDone={approval.error !== null && isPartlyDone(approval.error)}
      />
    </>
  );
}
