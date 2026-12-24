import { describeToolUse } from "../../../assistant/describe-tool-use";
import { getToolFailure } from "../../../assistant/get-tool-failure";
import { getCallOutcomes } from "../conversation/get-call-outcomes";
import type { StoredPart } from "../stored-content.schema";
import type { DelegateCall } from "./delegate.schema";

const MAX_CALLS = 25;
const MAX_DETAIL_CHARS = 120;
const MAX_TITLE_CHARS = 300;
/** The detail of a call that never reported back. */
export const UNSETTLED_DETAIL = "Cut off, so it may have gone through";

/**
 * What a crew member did, for Activity. It holds descriptions rather than inputs
 * and outputs because stored tool outputs are replayed to the model as history.
 */
export function getDelegateCalls(parts: StoredPart[]): DelegateCall[] {
  const all = parts.flatMap((part): DelegateCall[] => {
    if (part.type !== "dynamic-tool") return [];
    const { toolName, state, input, output, effect } = part;
    const isUnsettled = state === "input-available" && effect !== "read";
    const outcomes =
      effect === "change"
        ? getCallOutcomes(toolName, input, isUnsettled ? null : output)
        : [];
    const { title: asked, detail } = describeToolUse(toolName, input);
    // What came of a change rather than what it was for.
    const title = outcomes.map(({ text }) => text).join("; ") || asked;
    return [
      {
        title: title.slice(0, MAX_TITLE_CHARS),
        detail: isUnsettled
          ? UNSETTLED_DETAIL
          : (detail?.slice(0, MAX_DETAIL_CHARS) ?? null),
        outcome: getToolFailure(output) ? "failed" : "done",
        ...(effect && { effect }),
        ...(effect === "held" &&
          typeof output.approvalId === "string" && {
            approvalId: output.approvalId,
          }),
      },
    ];
  });
  if (all.length <= MAX_CALLS) return all;

  // Over the limit, lookups are dropped before anything that changed something.
  const isAction = (call: DelegateCall) => call.effect !== "read";
  const kept = [
    ...all.filter(isAction),
    ...all.filter((call) => !isAction(call)),
  ].slice(0, MAX_CALLS);
  const omitted = all.filter((call) => !kept.includes(call));
  return [
    ...all.filter((call) => kept.includes(call)),
    {
      title: `${omitted.length} more steps, not listed`,
      detail: null,
      outcome: omitted.some(({ outcome }) => outcome === "failed")
        ? "failed"
        : "done",
      effect: omitted.some(isAction) ? "change" : "read",
    },
  ];
}
