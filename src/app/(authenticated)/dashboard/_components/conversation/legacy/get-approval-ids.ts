import type { UIMessage } from "@ai-sdk/react";
import { isToolUIPart } from "ai";
import { getPartApprovalIds } from "../../tool-results/tool-log-entry";

const cache = new WeakMap<UIMessage, string[]>();

export function getApprovalIds(message: UIMessage): string[] {
  const cached = cache.get(message);
  if (cached) return cached;

  const ids = message.parts.flatMap((part) =>
    isToolUIPart(part) ? getPartApprovalIds(part) : [],
  );
  cache.set(message, ids);
  return ids;
}
