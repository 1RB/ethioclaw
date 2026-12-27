import type {
  ThreadMessage,
  ThreadQuote,
} from "~/server/api/routers/conversation/thread-message";
import { describeFiles } from "./describe-files";
import { getTargetFiles } from "./get-target-files";
import { groupSentFiles } from "./group-sent-files";
import type { ShownFile } from "./shown-file";

/** What a quote is of, if that has no words. The server names files by their names. */
export function getQuotedFiles(
  message: ThreadMessage,
  { bubbleKey, approvalId, excerpt }: ThreadQuote,
): ShownFile[] {
  if (approvalId) return [];
  if (message.role === "user") {
    const hasWords = message.parts.some(
      (part) => part.type === "text" && part.text.trim() !== "",
    );
    return hasWords ? [] : getTargetFiles(message, { bubbleKey });
  }
  if (bubbleKey !== "") return [];
  const groups = [...groupSentFiles(message.parts).values()];
  return (
    groups.find(
      (files) =>
        files.map(({ name }) => name).join(", ") === excerpt ||
        describeFiles(files) === excerpt,
    ) ?? []
  );
}
