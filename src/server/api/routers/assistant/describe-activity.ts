import { classifyToolCall } from "../trustclaw/agent/approvals/classify-tool-call";
import { getCallOutcomes } from "../trustclaw/agent/conversation/get-call-outcomes";
import {
  describeToolUse,
  isBuiltInTool,
  type ToolUseDescription,
} from "./describe-tool-use";
import type { ActivityToolPart } from "./getActivity.schema";
import { getToolFailure } from "./get-tool-failure";

const MAX_TITLE_CHARS = 300;

/** What came of a call, where that is known, rather than what was asked for. */
export function describeActivity({
  toolName,
  state,
  input,
  output,
  effect,
}: ActivityToolPart): ToolUseDescription {
  const asked = describeToolUse(toolName, input);
  const isHeld = effect === "held" || output.status === "approval_required";
  if (isHeld || getToolFailure(output) !== null) return asked;

  // Its effect is "change" only once it does change something
  if (toolName === "change_settings" && effect !== "change") {
    return { title: "Left its settings as they were", detail: null };
  }

  const hasAnswer = state === "output-available";
  if (
    hasAnswer &&
    !isBuiltInTool(toolName) &&
    !classifyToolCall(toolName, input).needsApproval
  ) {
    return {
      title:
        asked.detail === "Web"
          ? "Searched the web"
          : `Checked ${asked.detail ?? "an app"}`,
      detail: asked.title,
    };
  }
  if (effect !== "change") return asked;

  const title = getCallOutcomes(toolName, input, hasAnswer ? output : null)
    .map(({ text }) => text)
    .join("; ")
    .slice(0, MAX_TITLE_CHARS);
  if (!title) return asked;
  // It names every change, and what was asked for can be more than that
  if (toolName === "change_settings") return { title, detail: null };

  const isSaid = asked.detail !== null && title.includes(asked.detail);
  if (isSaid) return { title, detail: null };
  // "Clicked on a website" alone doesn't say what for
  const hasReason = typeof input.thought === "string" && input.thought !== "";
  return {
    title,
    detail:
      asked.detail === "Browser" && hasReason ? asked.title : asked.detail,
  };
}
