import { classifyToolCall } from "../trustclaw/agent/approvals/classify-tool-call";
import { buildTitle } from "../trustclaw/agent/approvals/build-title";
import { describeApp } from "../trustclaw/agent/approvals/describe-app";

const BUILT_IN_TITLES: Record<string, string> = {
  memory_save: "Saved to memory",
  memory_search: "Looked through memory",
  panel_save: "Updated a list or tracker",
  panel_list: "Checked your lists and trackers",
  suggest_action: "Suggested something",
  change_settings: "Changed its settings",
  brief_publish: "Published your brief",
  delegate: "Handed work to the crew",
  read_file: "Read a file",
  list_files: "Looked through the files",
  attach_file: "Got a file ready to send",
  create_file: "Made a file",
  create_image: "Drew a picture",
  send_file: "Got a file for you",
  browser_open: "Opened a website",
  browser_look: "Read a website",
  browser_follow: "Followed a link",
  browser_history: "Went to another page",
  browser_tabs: "Looked through the open tabs",
  browser_screenshot: "Looked at a website",
  browser_scroll: "Scrolled on a website",
  browser_hover: "Looked closer at a website",
  browser_hand_over: "Asked you to take over the browser",
  COMPOSIO_SEARCH_TOOLS: "Looked for the right tool",
  COMPOSIO_GET_TOOL_SCHEMAS: "Read how a tool works",
  COMPOSIO_MANAGE_CONNECTIONS: "Set up a connection",
  COMPOSIO_WAIT_FOR_CONNECTIONS: "Waited for a connection",
};

const DETAIL_KEYS = [
  "title",
  "headline",
  "content",
  "query",
  "task",
  "prompt",
  "url",
  "name",
  "reason",
];

/** Calls that only steer the conversation. They are nobody's activity. */
const SILENT_TOOLS = new Set([
  "acknowledge",
  "react",
  "withdraw_request",
  // What it ran is listed with the card.
  "approve_request",
]);

/** Null for a call to an app. */
function getBuiltInTitle(
  toolName: string,
  input: Record<string, unknown>,
): string | null {
  if (toolName === "schedule") {
    if (input.action === "create") return "Scheduled a task";
    return input.action === "delete"
      ? "Deleted a scheduled task"
      : "Checked the scheduled tasks";
  }
  return Object.hasOwn(BUILT_IN_TITLES, toolName)
    ? (BUILT_IN_TITLES[toolName] ?? null)
    : null;
}

export function isBuiltInTool(toolName: string): boolean {
  return getBuiltInTitle(toolName, {}) !== null;
}

export function isSilentTool(toolName: string): boolean {
  return SILENT_TOOLS.has(toolName);
}

export interface ToolUseDescription {
  /** For an app's call, one sentence without the app, as on its card. */
  title: string;
  /** For an app's call, the app. */
  detail: string | null;
}

/** Plain-language description of a tool call, shared by chat and Activity. */
export function describeToolUse(
  toolName: string,
  input: Record<string, unknown>,
): ToolUseDescription {
  const builtIn = getBuiltInTitle(toolName, input);
  if (!builtIn) {
    const { slugs } = classifyToolCall(toolName, input);
    return { title: buildTitle(slugs, input), detail: describeApp(slugs).name };
  }

  const detail = DETAIL_KEYS.map((key) => input[key]).find(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  return { title: builtIn, detail: detail?.slice(0, 300) ?? null };
}
