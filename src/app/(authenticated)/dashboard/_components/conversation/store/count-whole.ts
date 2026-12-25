import type { ThreadPart } from "~/server/api/routers/conversation/thread-message";
import { getApprovalIds } from "../message/get-approval-ids";

/**
 * How many parts of a running reply can be shown. Words below a request that
 * waits come once they are all there: growing line by line, they would push its
 * buttons away from under a finger.
 */
export function countWhole(
  parts: ThreadPart[],
  isWaiting: (approvalId: string) => boolean,
): number {
  const hasWaiting = () =>
    parts.some(
      (part) =>
        part.type === "dynamic-tool" && getApprovalIds(part).some(isWaiting),
    );
  return parts.at(-1)?.type === "text" && hasWaiting()
    ? parts.length - 1
    : parts.length;
}
