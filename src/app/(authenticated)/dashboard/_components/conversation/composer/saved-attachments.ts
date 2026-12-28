import moment from "moment";
import { z } from "zod";
import { threadFilePart } from "~/server/api/routers/conversation/thread-message";
import { LOCAL_KEY_PREFIX } from "../contract";

/** The server removes files that no message was sent with after 30. */
const KEEP_DAYS = 29;

const savedAttachments = z.array(
  z.object({ file: threadFilePart, addedAt: z.number() }),
);
export type SavedAttachment = z.infer<typeof savedAttachments>[number];

export const getAttachmentsKey = (instanceId: string) =>
  `${LOCAL_KEY_PREFIX}files:${instanceId}`;

/** Files that were uploaded for a message that isn't sent yet. */
export function readAttachments(instanceId: string): SavedAttachment[] {
  try {
    const saved = localStorage.getItem(getAttachmentsKey(instanceId));
    const oldest = moment().subtract(KEEP_DAYS, "days").valueOf();
    return saved
      ? savedAttachments
          .parse(JSON.parse(saved))
          .filter(({ addedAt }) => addedAt > oldest)
      : [];
  } catch {
    return [];
  }
}

export function writeAttachments(
  instanceId: string,
  attachments: SavedAttachment[],
): void {
  const key = getAttachmentsKey(instanceId);
  try {
    if (attachments.length === 0) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(attachments));
  } catch {
    // Full or blocked. They are still there until the page is closed
  }
}
