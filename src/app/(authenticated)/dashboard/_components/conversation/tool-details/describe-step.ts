import { z } from "zod";
import { describeToolUse } from "~/server/api/routers/assistant/describe-tool-use";
import { classifyToolCall } from "~/server/api/routers/trustclaw/agent/approvals/classify-tool-call";
import { describeApp } from "~/server/api/routers/trustclaw/agent/approvals/describe-app";
import { describeSlug } from "~/server/api/routers/trustclaw/agent/approvals/describe-slug";
import { changeSettingsOutput } from "~/server/api/routers/trustclaw/agent/tools/change-settings.schema";
import { parseMultiExecArgs } from "../../tool-results/multi-exec/schema";
import type { ToolLogEntry } from "../../tool-results/tool-log-entry";

const delegateArgs = z.object({ name: z.string().min(1) });

const text = z.string().trim().min(1).optional().catch(undefined);
const subject = z.object({ query: text, title: text, url: text });
const batch = z.object({
  tools: z.array(z.object({ arguments: subject.optional().catch(undefined) })),
});

/** What an app was asked for, such as the words of a search. */
function getSubject(args: ToolLogEntry["args"]): string | null {
  const tools = batch.safeParse(args).data?.tools;
  const calls = tools
    ? tools.map((tool) => tool.arguments)
    : [subject.safeParse(args).data];
  const subjects = calls.flatMap(
    (call) => call?.query ?? call?.title ?? call?.url ?? [],
  );
  return subjects.length > 0 ? subjects.join(", ") : null;
}

/** Only the first letter, since there may be names further on. */
const lowerFirst = (sentence: string) =>
  /^[A-Z][a-z]/.test(sentence)
    ? sentence.charAt(0).toLowerCase() + sentence.slice(1)
    : sentence;

const RUNNING_LABELS: Record<string, string> = {
  memory_save: "Remembering that",
  memory_search: "Looking through memory",
  schedule: "Updating your schedule",
  panel_save: "Updating a list or tracker",
  panel_list: "Checking your lists and trackers",
  suggest_action: "Suggesting something",
  change_settings: "Changing its settings",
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
  const running = describeRunning(entry);
  if (entry.toolName === "schedule" && entry.status === "stopped") {
    return { title: "Scheduled tasks", running, detail };
  }
  if (entry.toolName === "change_settings") {
    if (entry.status === "stopped") {
      return { title: "Its settings", running, detail: null };
    }
    const { done } = changeSettingsOutput.safeParse(entry.result).data ?? {};
    return { title: done?.join(". ") ?? title, running, detail: null };
  }
  const app = describeApp(
    classifyToolCall(entry.toolName, entry.args).slugs,
  ).name;
  if (entry.status === "complete" && detail === app) {
    return {
      title: `${app}: ${lowerFirst(title)}`,
      running,
      detail: getSubject(entry.args),
    };
  }
  return { title, running, detail };
}
