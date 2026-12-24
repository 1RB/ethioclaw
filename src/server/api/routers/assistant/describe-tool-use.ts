import { z } from "zod";
import { describeSlug } from "../trustclaw/agent/approvals/describe-slug";

const multiExecuteInput = z.object({
  tools: z.array(z.object({ tool_slug: z.string() })),
});

const BUILT_IN_TITLES: Record<string, string> = {
  memory_save: "Remembered something",
  memory_search: "Looked through memory",
  schedule: "Managed scheduled tasks",
  panel_save: "Built a panel",
  panel_list: "Checked your panels",
  suggest_action: "Added a to-do",
  brief_publish: "Published your brief",
  delegate: "Handed work to the crew",
  COMPOSIO_SEARCH_TOOLS: "Looked for the right tool",
  COMPOSIO_GET_TOOL_SCHEMAS: "Read how a tool works",
  COMPOSIO_MANAGE_CONNECTIONS: "Set up a connection",
  COMPOSIO_WAIT_FOR_CONNECTIONS: "Waited for a connection",
};

const DETAIL_KEYS = ["thought", "title", "headline", "content", "query", "task"];

export interface ToolUseDescription {
  title: string;
  detail: string | null;
}

/** Plain-language description of a tool call, shared by chat and Activity. */
export function describeToolUse(
  toolName: string,
  input: Record<string, unknown>,
): ToolUseDescription {
  const multi = multiExecuteInput.safeParse(input);
  const title = multi.success
    ? [...new Set(multi.data.tools.map((t) => describeSlug(t.tool_slug)))].join(" + ")
    : (BUILT_IN_TITLES[toolName] ?? describeSlug(toolName));

  const detail = DETAIL_KEYS.map((key) => input[key]).find(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  return { title: title || "Used a tool", detail: detail?.slice(0, 300) ?? null };
}
