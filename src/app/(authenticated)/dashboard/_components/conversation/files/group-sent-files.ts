import type {
  ThreadFilePart,
  ThreadPart,
} from "~/server/api/routers/conversation/thread-message";
import { getSentFile } from "./get-sent-file";

/** Files the assistant sent right after each other, by the part of the first one. */
export function groupSentFiles(
  parts: ThreadPart[],
): Map<number, ThreadFilePart[]> {
  const groups = new Map<number, ThreadFilePart[]>();
  let open: ThreadFilePart[] | null = null;
  for (const [index, part] of parts.entries()) {
    const file = getSentFile(part);
    if (!file) {
      open = null;
    } else if (open) {
      open.push(file);
    } else {
      open = [file];
      groups.set(index, open);
    }
  }
  return groups;
}
