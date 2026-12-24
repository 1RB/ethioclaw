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
  "REPLACE", "EDIT", "MODIFY", "RENAME", "COPY", "DUPLICATE", "IMPORT", "SYNC",
  "RESET", "RESTORE", "START", "STOP", "PAUSE", "RESUME", "RESTART", "ASSIGN",
  "UNASSIGN", "ACCEPT", "DECLINE", "REJECT", "SAVE", "GENERATE", "INVOKE",
  "CALL", "DEPLOY", "INSTALL", "UNINSTALL", "PURCHASE", "CHECKOUT", "SCHEDULE",
  "RESCHEDULE", "SIGN", "LOCK", "UNLOCK", "BLOCK", "UNBLOCK", "FOLLOW",
  "UNFOLLOW", "LIKE", "UNLIKE", "PIN", "UNPIN", "JOIN", "LEAVE", "ATTACH",
  "DETACH", "CONVERT", "APPEND", "FORMAT", "SORT", "PURGE", "DROP", "ROTATE",
]);

// A caller-supplied address can carry private data out, so opening one is held.
const OUTBOUND_WORDS = new Set([
  "URL", "URLS", "SCRAPE", "CRAWL", "WEBPAGE", "WEBSITE", "WEBHOOK", "HTTP",
]);

// Every slug here starts with the word SEARCH, so the verb proves nothing.
const SEARCH_TOOLKIT_PREFIX = "COMPOSIO_SEARCH_";
const SAFE_SEARCH_SLUGS = new Set(
  [
    "WEB", "SEARCH", "DUCK_DUCK_GO", "DUCK_DUCK_GO_SEARCH", "NEWS",
    "NEWS_SEARCH", "IMAGE", "IMAGE_SEARCH", "EVENT", "EVENT_SEARCH", "FINANCE",
    "FINANCE_SEARCH", "SCHOLAR", "SCHOLAR_SEARCH", "SHOPPING",
    "SHOPPING_SEARCH", "TRENDS", "TRENDS_SEARCH", "GOOGLE_MAPS",
    "GOOGLE_MAPS_SEARCH", "FLIGHTS", "HOTELS", "TRIP_ADVISOR", "AMAZON",
    "WALMART", "TAVILY", "TAVILY_SEARCH", "EXA_ANSWER", "EXA_SIMILARLINK",
  ].map((name) => SEARCH_TOOLKIT_PREFIX + name),
);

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

/**
 * First of two checks: the name must look like a plain read. `isTaggedReadOnly`
 * then has to agree before a call runs unattended.
 */
export function isReadOnlySlug(slug: string): boolean {
  const upper = slug.toUpperCase();
  if (KNOWN_READ_SLUGS.has(upper)) return true;
  if (upper.startsWith(SEARCH_TOOLKIT_PREFIX)) {
    return SAFE_SEARCH_SLUGS.has(upper);
  }

  const words = upper.split("_");
  const toolkitLength = TWO_WORD_TOOLKITS.has(words.slice(0, 2).join("_"))
    ? 2
    : 1;
  const verb = words[toolkitLength];
  if (!verb || !READ_VERBS.has(verb)) return false;
  return !words
    .slice(toolkitLength)
    .some((word) => WRITE_WORDS.has(word) || OUTBOUND_WORDS.has(word));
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
