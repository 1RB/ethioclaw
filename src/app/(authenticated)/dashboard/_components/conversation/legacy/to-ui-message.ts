import type { UIMessage } from "@ai-sdk/react";
import type { RouterOutputs } from "~/clients/trpc";
import { getRunStatus } from "./get-run-status";

type HistoryMessage =
  RouterOutputs["trustclaw"]["getHistory"]["messages"][number];

// Refetches keep the identity of unchanged content, so caching on it keeps
// message identity too and memoised rows don't re-render.
const cache = new WeakMap<object, UIMessage>();

/** DB content is already in UIMessage parts format. */
export function toUIMessage({
  id,
  role,
  content,
  runStatus,
}: Pick<HistoryMessage, "id" | "role" | "content"> &
  Partial<Pick<HistoryMessage, "runStatus">>): UIMessage {
  const metadata = runStatus && { runStatus };
  if (!Array.isArray(content)) {
    const text = typeof content === "string" ? content : "";
    return { id, role, metadata, parts: text ? [{ type: "text", text }] : [] };
  }
  // The same content can turn up under another message: refetches also share it
  // between two messages that say the same thing.
  const cached = cache.get(content);
  if (
    cached?.id === id &&
    cached.role === role &&
    getRunStatus(cached) === runStatus
  ) {
    return cached;
  }

  const message: UIMessage = {
    id,
    role,
    metadata,
    parts: content as UIMessage["parts"],
  };
  cache.set(content, message);
  return message;
}
