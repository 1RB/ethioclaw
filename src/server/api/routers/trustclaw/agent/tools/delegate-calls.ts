import type { StepResult, ToolSet } from "ai";
import { describeToolUse } from "../../../assistant/describe-tool-use";
import { getToolFailure } from "../../../assistant/get-tool-failure";
import { activityToolPart } from "../../../assistant/getActivity.schema";
import { classifyToolCall } from "../approvals/classify-tool-call";
import { toMessageParts } from "../to-message-parts";
import type { DelegateCall } from "./delegate.schema";

const MAX_CALLS = 25;
const MAX_DETAIL_CHARS = 120;

/**
 * What a crew member did, for Activity. It holds descriptions rather than inputs
 * and outputs because stored tool outputs are replayed to the model as history.
 */
export function getDelegateCalls(steps: StepResult<ToolSet>[]): DelegateCall[] {
  const all = toMessageParts(steps).flatMap((part) => {
    const parsed = activityToolPart.safeParse(part);
    if (!parsed.success) return [];
    const { toolName, input, output } = parsed.data;
    const { title, detail } = describeToolUse(toolName, input);
    const call: DelegateCall = {
      title: title.slice(0, MAX_DETAIL_CHARS),
      detail: detail?.slice(0, MAX_DETAIL_CHARS) ?? null,
      outcome: getToolFailure(output) ? "failed" : "done",
      ...(output.status === "approval_required" &&
        typeof output.approvalId === "string" && {
          approvalId: output.approvalId,
        }),
    };
    return [{ call, isAction: classifyToolCall(toolName, input).needsApproval }];
  });
  if (all.length <= MAX_CALLS) return all.map(({ call }) => call);

  // Over the limit, lookups are dropped before anything that changed something.
  const kept = [
    ...all.filter(({ isAction }) => isAction),
    ...all.filter(({ isAction }) => !isAction),
  ].slice(0, MAX_CALLS);
  const omitted = all.filter((entry) => !kept.includes(entry));
  return [
    ...all.filter((entry) => kept.includes(entry)).map(({ call }) => call),
    {
      title: `${omitted.length} more steps, not listed`,
      detail: null,
      outcome: omitted.some(({ call }) => call.outcome === "failed")
        ? "failed"
        : "done",
    },
  ];
}
