import { classifyToolCall } from "../trustclaw/agent/approvals/classify-tool-call";
import { describeAction } from "../trustclaw/agent/approvals/describe-action";
import { getLiveLabel } from "./get-live-label";
import type { LiveAct } from "./live-act";

const BUILT_IN: Record<string, LiveAct> = {
  read_file: "reading",
  browser_look: "reading",
  browser_screenshot: "reading",
  browser_scroll: "reading",
  browser_hover: "reading",
  COMPOSIO_GET_TOOL_SCHEMAS: "reading",
  memory_search: "searching",
  list_files: "searching",
  panel_list: "searching",
  browser_open: "searching",
  browser_follow: "searching",
  browser_history: "searching",
  browser_tabs: "searching",
  COMPOSIO_SEARCH_TOOLS: "searching",
  browser_hand_over: "asking",
  COMPOSIO_WAIT_FOR_CONNECTIONS: "asking",
};

/** What the cat does during a step. Null when the step has no label either. */
export function getLiveAct(
  toolName: string,
  input: Record<string, unknown>,
): LiveAct | null {
  if (getLiveLabel(toolName, input) === null) return null;
  if (Object.hasOwn(BUILT_IN, toolName)) return BUILT_IN[toolName] ?? null;
  if (toolName === "delegate") return "working";
  const { needsApproval, slugs } = classifyToolCall(toolName, input);
  // The app's own tools have no slugs, and those left here make something
  if (slugs.length === 0 || needsApproval) return "working";
  return describeAction(slugs) === "Run code" ? "working" : "searching";
}
