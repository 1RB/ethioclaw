import { z } from "zod";

const READ_VERBS = new Set([
  "GET", "LIST", "SEARCH", "FETCH", "FIND", "RETRIEVE", "READ", "COUNT",
  "CHECK", "VIEW", "DESCRIBE", "LOOKUP",
]);

// Any of these anywhere in the slug wins over a read verb (GMAIL_GET_OR_CREATE…).
const WRITE_WORDS = new Set([
  "SEND", "CREATE", "UPDATE", "DELETE", "REMOVE", "ADD", "POST", "PUT",
  "PATCH", "INSERT", "UPSERT", "SET", "MARK", "MOVE", "ARCHIVE", "TRASH",
  "CLEAR", "EMPTY", "REPLY", "FORWARD", "PUBLISH", "SHARE", "INVITE", "PAY",
  "CHARGE", "REFUND", "TRANSFER", "BUY", "ORDER", "BOOK", "CANCEL", "MERGE",
  "CLOSE", "EXECUTE", "RUN", "WRITE", "UPLOAD", "SUBSCRIBE", "UNSUBSCRIBE",
  "ENABLE", "DISABLE", "GRANT", "REVOKE", "APPROVE", "SUBMIT", "TRIGGER",
]);

const TWO_WORD_TOOLKITS = new Set([
  "MICROSOFT_TEAMS", "ONE_DRIVE", "GOOGLE_MAPS", "GOOGLE_ANALYTICS",
  "SHARE_POINT",
]);

// Read-only slugs that put the noun before the verb.
const KNOWN_READ_SLUGS = new Set([
  "GOOGLECALENDAR_EVENTS_LIST",
  "GOOGLECALENDAR_EVENTS_GET",
  "GOOGLECALENDAR_FREE_BUSY_QUERY",
]);

const SAFE_META_TOOLS = new Set([
  "COMPOSIO_SEARCH_TOOLS",
  "COMPOSIO_GET_TOOL_SCHEMAS",
  "COMPOSIO_MANAGE_CONNECTIONS",
  "COMPOSIO_WAIT_FOR_CONNECTIONS",
]);

const multiExecuteInput = z.object({
  tools: z.array(z.object({ tool_slug: z.string().min(1) })).min(1),
});

/** Fails closed: a slug counts as read-only only when we positively recognise it. */
export function isReadOnlySlug(slug: string): boolean {
  const upper = slug.toUpperCase();
  if (KNOWN_READ_SLUGS.has(upper)) return true;

  const words = upper.split("_");
  const toolkitLength = TWO_WORD_TOOLKITS.has(words.slice(0, 2).join("_"))
    ? 2
    : 1;
  const verb = words[toolkitLength];
  if (!verb || !READ_VERBS.has(verb)) return false;
  return !words.slice(toolkitLength).some((word) => WRITE_WORDS.has(word));
}

export interface ToolCallClassification {
  needsApproval: boolean;
  slugs: string[];
}

export function classifyToolCall(
  toolName: string,
  input: Record<string, unknown>,
): ToolCallClassification {
  if (SAFE_META_TOOLS.has(toolName)) return { needsApproval: false, slugs: [] };

  if (toolName === "COMPOSIO_MULTI_EXECUTE_TOOL") {
    const parsed = multiExecuteInput.safeParse(input);
    if (!parsed.success) return { needsApproval: true, slugs: [toolName] };
    const slugs = parsed.data.tools.map((tool) => tool.tool_slug);
    return { needsApproval: !slugs.every(isReadOnlySlug), slugs };
  }

  // Workbench and bash can call connected apps from inside arbitrary code, so
  // they are held along with any tool we don't know.
  return {
    needsApproval: toolName.startsWith("COMPOSIO_") || !isReadOnlySlug(toolName),
    slugs: [toolName],
  };
}
