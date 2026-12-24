import type { UIMessage } from "@ai-sdk/react";
import type { RouterOutputs } from "~/clients/trpc";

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
}: Pick<HistoryMessage, "id" | "role" | "content">): UIMessage {
  if (!Array.isArray(content)) {
    const text = typeof content === "string" ? content : "";
    return { id, role, parts: text ? [{ type: "text", text }] : [] };
  }
  const cached = cache.get(content);
  if (cached) return cached;

  const message: UIMessage = {
    id,
    role,
    parts: content as UIMessage["parts"],
  };
  cache.set(content, message);
  return message;
}
