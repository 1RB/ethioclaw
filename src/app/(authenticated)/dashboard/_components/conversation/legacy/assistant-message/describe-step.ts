import { z } from "zod";
import { describeToolUse } from "~/server/api/routers/assistant/describe-tool-use";
import { describeSlug } from "~/server/api/routers/trustclaw/agent/approvals/describe-slug";
import { parseMultiExecArgs } from "../../../tool-results/multi-exec/schema";
import type { ToolLogEntry } from "../../../tool-results/tool-log-entry";

const delegateArgs = z.object({ name: z.string().min(1) });

const RUNNING_LABELS: Record<string, string> = {
  memory_save: "Remembering that",
  memory_search: "Looking through memory",
  schedule: "Updating your schedule",
  panel_save: "Building a panel",
  panel_list: "Checking your panels",
  suggest_action: "Adding a to-do",
  brief_publish: "Writing your brief",
  delegate: "Handing work to the crew",
  COMPOSIO_SEARCH_TOOLS: "Looking for the right tool",
  COMPOSIO_GET_TOOL_SCHEMAS: "Reading how a tool works",
  COMPOSIO_MANAGE_CONNECTIONS: "Setting up a connection",
  COMPOSIO_WAIT_FOR_CONNECTIONS: "Waiting for you to connect",
};

const READS = /_(FETCH|FIND|GET|LIST|QUERY|READ|SEARCH)(_|$)/;

function describeRunning({ toolName, args }: ToolLogEntry): string {
  const builtIn = RUNNING_LABELS[toolName];
  if (builtIn) return builtIn;

  const slugs = parseMultiExecArgs(args)?.slugs ?? [toolName];
  const first = slugs[0];
  if (!first) return "Working";
  if (/REMOTE_(WORKBENCH|BASH_TOOL)$/.test(first)) return "Running code";

  const apps = [...new Set(slugs.map((s) => describeSlug(s).split(":")[0]))];
  const verb = slugs.every((s) => READS.test(s)) ? "Checking" : "Working in";
  return `${verb} ${apps.join(" and ")}`;
}

export interface StepDescription {
  title: string;
  running: string;
  detail: string | null;
}

export function describeStep(entry: ToolLogEntry): StepDescription {
  const { title, detail } = describeToolUse(entry.toolName, entry.args);
  const delegate = delegateArgs.safeParse(entry.args);

  if (entry.toolName === "delegate" && delegate.success) {
    const { name } = delegate.data;
    return {
      title: `${name} worked on it`,
      running: `${name} is working on it`,
      detail,
    };
  }
  return { title, running: describeRunning(entry), detail };
}
