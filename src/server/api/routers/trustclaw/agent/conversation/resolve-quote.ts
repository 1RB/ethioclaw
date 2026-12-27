import type { MessageQuote } from "../../../conversation/send-message.schema";
import { stripLegacyTitle } from "../approvals/strip-legacy-title";
import { getBubbleText } from "../context/get-bubble-text";
import { getSentFileNames } from "../context/get-sent-file-names";
import { storedContent, type StoredPart } from "../stored-content.schema";
import type { NewMessage } from "./add-message";
import type { Tx } from "./with-instance-lock";

type QuoteFields = Pick<
  NewMessage,
  "quotedMessageId" | "quotedBubbleKey" | "quotedApprovalId" | "quotedText"
>;

function getQuotedText(
  parts: StoredPart[],
  bubbleKey: string,
  fileId: string | undefined,
): string {
  const names = fileId ? getSentFileNames(parts, fileId) : [];
  return names.join(", ") || getBubbleText(parts, bubbleKey);
}

/**
 * What a message quotes, read from the stored rows, since a client could claim
 * anything. Null if it isn't this instance's.
 */
export async function resolveQuote(
  tx: Tx,
  instanceId: string,
  { id, bubbleKey, approvalId, fileId }: MessageQuote,
): Promise<QuoteFields | null> {
  const message = await tx.message.findFirst({
    where: { id, instanceId, messageType: "regular" },
    select: { content: true, deletedAt: true },
  });
  if (!message) return null;

  const approval = approvalId
    ? await tx.approval.findFirst({
        where: { id: approvalId, instanceId },
        select: { title: true, slugs: true },
      })
    : null;
  if (approvalId && !approval) return null;

  const text = approval
    ? stripLegacyTitle(approval.title, approval.slugs)
    : getQuotedText(storedContent.parse(message.content), bubbleKey, fileId);
  return {
    quotedMessageId: id,
    quotedBubbleKey: bubbleKey,
    ...(approvalId && { quotedApprovalId: approvalId }),
    ...(!message.deletedAt && text && { quotedText: text }),
  };
}
