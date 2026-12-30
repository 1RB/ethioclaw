import { classifyToolCall } from "../trustclaw/agent/approvals/classify-tool-call";
import { describeAction } from "../trustclaw/agent/approvals/describe-action";
import { describeApp } from "../trustclaw/agent/approvals/describe-app";

const BUILT_IN: Record<string, string> = {
  memory_save: "Saving to memory",
  memory_search: "Looking through memory",
  schedule: "Updating your schedule",
  panel_save: "Updating a list or tracker",
  panel_list: "Checking your lists and trackers",
  suggest_action: "Suggesting something",
  change_settings: "Changing its settings",
  brief_publish: "Writing your brief",
  read_file: "Reading a file",
  list_files: "Looking through the files",
  attach_file: "Getting a file ready",
  create_file: "Making a file",
  create_image: "Drawing a picture",
  send_file: "Getting a file",
  browser_open: "Opening a website",
  browser_look: "Reading a website",
  browser_follow: "Following a link",
  browser_click: "Using a website",
  browser_fill: "Filling in a form",
  browser_click_at: "Using a website",
  browser_drag: "Using a website",
  browser_type: "Typing on a website",
  browser_key: "Using a website",
  browser_upload: "Uploading a file",
  browser_history: "Going to another page",
  browser_tabs: "Switching tabs",
  browser_screenshot: "Looking at a website",
  browser_scroll: "Scrolling a website",
  browser_hover: "Looking at a website",
  browser_hand_over: "Asking you to take over",
  approve_request: "Doing what you approved",
  COMPOSIO_SEARCH_TOOLS: "Looking for the right tool",
  COMPOSIO_GET_TOOL_SCHEMAS: "Reading how a tool works",
  COMPOSIO_MANAGE_CONNECTIONS: "Setting up a connection",
  COMPOSIO_WAIT_FOR_CONNECTIONS: "Waiting for you to connect",
};

/** The app's own tools that the user never hears of. */
const SILENT = new Set(["acknowledge", "react", "withdraw_request"]);

/** What a call that is running does, such as "Checking Gmail". */
export function getLiveLabel(
  toolName: string,
  input: Record<string, unknown>,
): string | null {
  if (SILENT.has(toolName)) return null;
  if (toolName === "delegate") {
    return typeof input.name === "string"
      ? `${input.name} is working on it`
      : "Handing work to the crew";
  }
  const builtIn = Object.hasOwn(BUILT_IN, toolName) && BUILT_IN[toolName];
  if (builtIn) return builtIn;

  const { needsApproval, slugs } = classifyToolCall(toolName, input);
  if (describeAction(slugs) === "Run code") return "Running code";
  const app = describeApp(slugs).name;
  return needsApproval ? `Working in ${app}` : `Checking ${app}`;
}
