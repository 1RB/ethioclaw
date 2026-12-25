import type { MessageQuote } from "../../../conversation/send-message.schema";
import { stripLegacyTitle } from "../approvals/strip-legacy-title";
import { getBubbleText } from "../context/get-bubble-text";
import { storedContent } from "../stored-content.schema";
import type { NewMessage } from "./add-message";
import type { Tx } from "./with-instance-lock";

type QuoteFields = Pick<
  NewMessage,
  "quotedMessageId" | "quotedBubbleKey" | "quotedApprovalId" | "quotedText"
>;

/**
 * What a message quotes, read from the stored rows, since a client could claim
 * anything. Null if it isn't this instance's.
 */
export async function resolveQuote(
  tx: Tx,
  instanceId: string,
  { id, bubbleKey, approvalId }: MessageQuote,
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
    : getBubbleText(storedContent.parse(message.content), bubbleKey);
  return {
    quotedMessageId: id,
    quotedBubbleKey: bubbleKey,
    ...(approvalId && { quotedApprovalId: approvalId }),
    ...(!message.deletedAt && text && { quotedText: text }),
  };
}
