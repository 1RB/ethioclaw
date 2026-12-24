import { z } from "zod";
import { classifyToolCall } from "~/server/api/routers/trustclaw/agent/approvals/classify-tool-call";
import { describeApp } from "~/server/api/routers/trustclaw/agent/approvals/describe-app";
import type { ThreadItem } from "../contract";

const crewCall = z.object({ name: z.string().min(1) });

function joinNames(names: string[]): string {
  const last = names[names.length - 1] ?? "";
  if (names.length < 2) return last;
  return `${names.slice(0, -1).join(", ")} and ${last}`;
}

const cache = new WeakMap<ThreadItem, { summary: string | null }>();

/**
 * The quiet line under a finished reply, such as "Checked Gmail and Calendar".
 * Null if there is nothing worth a look: what was changed has its own receipt.
 */
export function getWorkSummary(message: ThreadItem): string | null {
  let known = cache.get(message);
  if (!known) {
    known = { summary: createWorkSummary(message) };
    cache.set(message, known);
  }
  return known.summary;
}

function createWorkSummary({ parts }: ThreadItem): string | null {
  const apps = new Set<string>();
  const crew = new Set<string>();

  for (const part of parts) {
    if (part.type !== "dynamic-tool") continue;
    if (part.toolName === "delegate") {
      const call = crewCall.safeParse(part.input);
      if (call.success) crew.add(call.data.name);
      continue;
    }
    // Finding and preparing tools is no look at anyone's data.
    const isOwn = !/^[A-Z]/.test(part.toolName);
    const isBatch = part.toolName.endsWith("MULTI_EXECUTE_TOOL");
    const isMeta = part.toolName.startsWith("COMPOSIO_") && !isBatch;
    if (isOwn || isMeta || part.effect !== "read") continue;
    const { slugs } = classifyToolCall(part.toolName, part.input);
    slugs.forEach((slug) => apps.add(describeApp([slug]).name));
  }

  const notes = [
    apps.size > 0 && `Checked ${joinNames([...apps])}`,
    crew.size > 0 && `${joinNames([...crew])} worked on it`,
  ].filter((note) => note !== false);
  return notes.length > 0 ? notes.join(". ") : null;
}
