import type { ThreadMessage } from "~/server/api/routers/conversation/thread-message";
import type { BubbleTarget } from "../contract";
import { groupSentFiles } from "./group-sent-files";
import type { ShownFile } from "./shown-file";

/** What a bubble shows besides words. For the key "", that of the whole message. */
export function getTargetFiles(
  { role, parts }: ThreadMessage,
  {
    bubbleKey,
    approvalId,
    fileId,
  }: Pick<BubbleTarget, "bubbleKey" | "approvalId" | "fileId">,
): ShownFile[] {
  if (approvalId || bubbleKey !== "") return [];
  if (role === "user") {
    return parts.flatMap((part) =>
      part.type === "image" || part.type === "file" ? [part] : [],
    );
  }
  const groups = [...groupSentFiles(parts).values()];
  return fileId
    ? (groups.find(([first]) => first?.fileId === fileId) ?? [])
    : groups.flat();
}
